import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  receivePhotoProof,
  sendCheckIn,
  sendFriendBetrayalAlert,
} from "./linq";
import {
  hashSenderId,
  isNamedFriend,
  normalizeFriendName,
  toPublicRansom,
  toRedactedTurn,
} from "./redact";
import {
  buildNaughtyReceipt,
  evaluateProofWithShelled,
  generateDissTrackWithShelled,
} from "./shelled";
import type {
  CreateRansomInput,
  DissTrack,
  HeatLevel,
  ProofCheckResult,
  PublicRansomCase,
  RansomCase,
  RedactedTurn,
  StoreCounts,
  TurnRecord,
} from "./types";

interface ActiveSenderMapping {
  ransomId: string;
  chatId?: string;
  updatedAt: string;
}

interface PersistedState {
  ransoms: RansomCase[];
  turns: RedactedTurn[];
  visits: number;
  uniqueSenders: string[];
  activeBySender: Record<string, ActiveSenderMapping>;
  seenEvents: Record<string, number>;
  counter: number;
}

const REDIS_KEYS = {
  casePrefix: "sr:case:",
  casesList: "sr:cases",
  counter: "sr:counter",
  activePrefix: "sr:active:",
  turnsList: "sr:turns",
  visits: "sr:visits",
  sendersSet: "sr:senders",
  webhookPrefix: "sr:webhook:",
} as const;

const MAX_REDIS_CASES = 100;
const MAX_REDIS_TURNS = 20;
const WEBHOOK_TTL_SECONDS = 3600;
const ACTIVE_SENDER_TTL_SECONDS = 60 * 60 * 24 * 7;
const MAX_REDIS_CASE_BYTES = 650_000;

const DATA_DIR =
  process.platform === "win32"
    ? join(tmpdir(), "santas-ransom")
    : "/tmp/santas-ransom";
const DATA_FILE = join(DATA_DIR, "store.json");
let diskWritable = true;

interface RedisConfig {
  url: string;
  token: string;
}

export interface RedisErrorInfo {
  command: string;
  status?: number;
  message: string;
  at: string;
}

const REDIS_TIMEOUT_MS = 6000;
let lastRedisError: RedisErrorInfo | null = null;

function recordRedisError(
  command: string,
  message: string,
  status?: number
): void {
  const cleanMsg = message.trim().slice(0, 240) || "Unknown Redis error";
  lastRedisError = {
    command,
    status,
    message: cleanMsg,
    at: new Date().toISOString(),
  };
  console.error(
    `[santas-ransom:redis] ${command} failed${status ? ` (HTTP ${status})` : ""}: ${cleanMsg}`
  );
}

function getRedisConfig(): RedisConfig | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ""
  )
    .trim()
    .replace(/\/$/, "");
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ""
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

export function getStorageBackend(): "redis" | "tmp" {
  return getRedisConfig() ? "redis" : "tmp";
}

export function getLastRedisError(): RedisErrorInfo | null {
  return lastRedisError;
}

async function fetchWithSingleRetry(
  url: string,
  init: RequestInit,
  opLabel: string
): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
  } catch (firstErr) {
    const msg =
      firstErr instanceof Error ? firstErr.message : String(firstErr);
    console.error(
      `[santas-ransom:redis] ${opLabel} network attempt 1 failed (${msg}), retrying once...`
    );
    await new Promise((resolve) => setTimeout(resolve, 120));
    return await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
  }
}

async function redisCommand<T = unknown>(
  command: Array<string | number>
): Promise<{ ok: true; result: T } | { ok: false; error?: string }> {
  const cfg = getRedisConfig();
  if (!cfg) return { ok: false, error: "redis-not-configured" };
  const opName = String(command[0] || "CMD").toUpperCase();

  try {
    const res = await fetchWithSingleRetry(
      cfg.url,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(command),
      },
      opName
    );
    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      recordRedisError(opName, bodyText || res.statusText, res.status);
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as { result?: T; error?: string };
    if (data.error) {
      recordRedisError(opName, data.error, res.status);
      return { ok: false, error: data.error };
    }
    return { ok: true, result: data.result as T };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordRedisError(opName, msg);
    return { ok: false, error: msg };
  }
}

async function redisPipeline(
  commands: Array<Array<string | number>>
): Promise<{ ok: true; results: unknown[] } | { ok: false; error?: string }> {
  const cfg = getRedisConfig();
  if (!cfg) return { ok: false, error: "redis-not-configured" };
  const opLabel = `PIPELINE(${commands.map((c) => String(c[0] || "")).join(",")})`;

  try {
    const res = await fetchWithSingleRetry(
      `${cfg.url}/pipeline`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(commands),
      },
      opLabel
    );
    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      recordRedisError(opLabel, bodyText || res.statusText, res.status);
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const items = (await res.json()) as Array<{
      result?: unknown;
      error?: string;
    }>;
    if (!Array.isArray(items)) {
      recordRedisError(opLabel, "Expected JSON array from /pipeline");
      return { ok: false, error: "invalid-pipeline-response" };
    }
    const failedIdx = items.findIndex((item) => Boolean(item?.error));
    if (failedIdx >= 0) {
      const errMsg = `cmd[${failedIdx}] ${String(commands[failedIdx]?.[0] || "")}: ${items[failedIdx]?.error}`;
      recordRedisError(opLabel, errMsg, res.status);
      return { ok: false, error: errMsg };
    }
    return { ok: true, results: items.map((item) => item?.result) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordRedisError(opLabel, msg);
    return { ok: false, error: msg };
  }
}

export async function pingRedis(): Promise<{
  configured: boolean;
  healthy: boolean;
  ping: string | null;
  lastError: RedisErrorInfo | null;
}> {
  if (!getRedisConfig()) {
    return {
      configured: false,
      healthy: false,
      ping: null,
      lastError: lastRedisError,
    };
  }
  const res = await redisCommand<string>(["PING"]);
  return {
    configured: true,
    healthy: res.ok && String(res.result || "").toUpperCase() === "PONG",
    ping: res.ok ? String(res.result || "") : null,
    lastError: lastRedisError,
  };
}

function serializeCaseForRedis(ransom: RansomCase): string {
  const raw = JSON.stringify(ransom);
  if (Buffer.byteLength(raw, "utf8") <= MAX_REDIS_CASE_BYTES) {
    return raw;
  }

  // Keep Upstash REST writes well under the 1 MB free-tier request limit
  // while preserving all metadata, AI Vision observations, and chat thread.
  const trimmedProof: RansomCase = {
    ...ransom,
    proofImageDataUrl:
      ransom.proofImageDataUrl &&
      Buffer.byteLength(ransom.proofImageDataUrl, "utf8") > 350_000
        ? undefined
        : ransom.proofImageDataUrl,
  };
  const pass1 = JSON.stringify(trimmedProof);
  if (Buffer.byteLength(pass1, "utf8") <= MAX_REDIS_CASE_BYTES) {
    return pass1;
  }

  const trimmedBoth: RansomCase = {
    ...trimmedProof,
    confessionImageDataUrl:
      trimmedProof.confessionImageDataUrl &&
      Buffer.byteLength(trimmedProof.confessionImageDataUrl, "utf8") > 250_000
        ? undefined
        : trimmedProof.confessionImageDataUrl,
  };
  return JSON.stringify(trimmedBoth);
}

function parseJsonSafe<T>(raw: unknown): T | null {
  if (raw && typeof raw === "object") {
    return raw as T;
  }
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const first = JSON.parse(raw) as unknown;
    // Guard against accidentally double-encoded JSON strings
    if (typeof first === "string" && first.trim().startsWith("{")) {
      return JSON.parse(first) as T;
    }
    return first as T;
  } catch {
    return null;
  }
}

function buildSeededData(): {
  ransoms: RansomCase[];
  turns: RedactedTurn[];
} {
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  const case1: RansomCase = {
    id: "SR-1042",
    goal: "Ship v1 before 11 PM",
    deadlineMinutes: 60,
    createdAt: new Date(now - 9 * hour).toISOString(),
    expiresAt: new Date(now - 8 * hour).toISOString(),
    heatLevel: "NUCLEAR",
    confession:
      "I told my co-founder I was refactoring auth while playing Balatro for four hours.",
    ownerPhone: "+1 555-0112",
    ownerHash: hashSenderId("seed-case-1042"),
    friendName: "Maya",
    witnessCode: "JOIN SR-1042",
    witnessVerified: true,
    witnessJoinedAt: new Date(now - 8.8 * hour).toISOString(),
    status: "LEAKED",
    resolvedAt: new Date(now - 8 * hour).toISOString(),
    friendBetrayalText: [
      "[Alert for Witness Maya · Case SR-1042]",
      'Your friend failed "Ship v1 before 11 PM" (NUCLEAR pact).',
      'Unsealed confession: "I told my co-founder I was refactoring auth while playing Balatro for four hours."',
      "Attached: Rudolph's 8-bar diss tape. Do not let them live this down.",
    ].join("\n"),
    dissTrack: {
      title: 'COAL FOR "SHIP V1 BEFORE 11"',
      bpm: 92,
      bars: [
        'Clock hit zero on "Ship v1 before 11 PM", zero proof sitting in the thread,',
        "Swore it was a nuclear sprint, then folded right back into bed.",
        "North Pole wiretap never blinks, Rudolph bounced the beat for Maya,",
        "Told the Slack channel deep in auth while drawing jokers like a pariah.",
        "Unsealed the envelope clean, read the secret right out of your file:",
        '"I told my co-founder I was refactoring auth while playing Balatro for four hours", sent down the dial.',
        "No chimney, no mercy, just bells and a LEAKED stamp in red ink,",
        "Keep your next promise on time, before Maya shares this link.",
      ],
      summaryLine: "Confession unsealed for Maya. Diss tape live.",
      engine: "local-fallback",
    },
    receipt: {
      receiptNo: "NP-SR1042-LEAK",
      issuedAt: new Date(now - 8 * hour).toISOString(),
      verdict: "NAUGHTY",
      goal: "Ship v1 before 11 PM",
      heatLevel: "NUCLEAR",
      outcomeLine: "EXPOSED DIRECTLY TO MAYA ON IMESSAGE",
      santaNote:
        "Zero photo proof received. Confession unsealed. Diss tape live.",
      engine: "local-fallback",
    },
    thread: [
      {
        id: "seed-1042-1",
        sender: "santa",
        text: 'Case SR-1042 sealed (NUCLEAR). Goal: "Ship v1 before 11 PM" (60m). Text photo proof before zero, or Maya gets the unsealed confession and Rudolph\'s diss track.',
        timestamp: new Date(now - 9 * hour).toISOString(),
      },
      {
        id: "seed-1042-2",
        sender: "friend_alert",
        text: [
          "[Alert for Witness Maya · Case SR-1042]",
          'Your friend failed "Ship v1 before 11 PM" (NUCLEAR pact).',
          'Unsealed confession: "I told my co-founder I was refactoring auth while playing Balatro for four hours."',
          "Attached: Rudolph's 8-bar diss tape. Do not let them live this down.",
        ].join("\n"),
        timestamp: new Date(now - 8 * hour).toISOString(),
      },
    ],
    seeded: true,
  };

  const case2: RansomCase = {
    id: "SR-1087",
    goal: "Run 5k in the rain",
    deadlineMinutes: 60,
    createdAt: new Date(now - 5 * hour).toISOString(),
    expiresAt: new Date(now - 4 * hour).toISOString(),
    heatLevel: "SPICY",
    confession:
      "I bought a marathon bumper sticker and never ran past a bus stop.",
    ownerPhone: "+1 555-0133",
    ownerHash: hashSenderId("seed-case-1087"),
    friendName: "Devon",
    witnessCode: "JOIN SR-1087",
    witnessVerified: false,
    status: "CLEARED",
    proofCaption: "Strava 5.04 km screenshot in pouring rain. Shoes ruined.",
    proofResult: {
      passed: true,
      verdict: "CLEARED",
      observed: "Wet running shoes and a 5.04 km outdoor activity log.",
      santaReply:
        "Verified 5.04 km in the rain. Reluctantly cleared. Your bumper sticker confession stays locked away. Dry your socks.",
      engine: "local-fallback",
      checkedAt: new Date(now - 4.3 * hour).toISOString(),
    },
    receipt: {
      receiptNo: "NP-SR1087-CLR",
      issuedAt: new Date(now - 4.3 * hour).toISOString(),
      verdict: "NICE",
      goal: "Run 5k in the rain",
      heatLevel: "SPICY",
      outcomeLine: "CONFESSION STAYED SEALED · NICE LIST",
      santaNote:
        "Verified 5.04 km in the rain. Reluctantly cleared. Confession remains sealed.",
      engine: "local-fallback",
    },
    resolvedAt: new Date(now - 4.3 * hour).toISOString(),
    thread: [
      {
        id: "seed-1087-1",
        sender: "santa",
        text: 'Case SR-1087 sealed (SPICY). Goal: "Run 5k in the rain" (60m). Text photo proof before zero, or Devon gets your unsealed confession and Rudolph\'s diss track.',
        timestamp: new Date(now - 5 * hour).toISOString(),
      },
      {
        id: "seed-1087-2",
        sender: "user",
        text: "Strava 5.04 km screenshot in pouring rain. Shoes ruined.",
        imageLabel: "STRAVA_RAIN_5K.JPG",
        timestamp: new Date(now - 4.35 * hour).toISOString(),
      },
      {
        id: "seed-1087-3",
        sender: "santa",
        text: "Verified 5.04 km in the rain. Reluctantly cleared. Your bumper sticker confession stays locked away. Dry your socks.",
        timestamp: new Date(now - 4.3 * hour).toISOString(),
      },
    ],
    seeded: true,
  };

  const case3: RansomCase = {
    id: "SR-1103",
    goal: "Zero DoorDash for 24 hours",
    deadlineMinutes: 60,
    createdAt: new Date(now - 3 * hour).toISOString(),
    expiresAt: new Date(now - 2 * hour).toISOString(),
    heatLevel: "NUCLEAR",
    confession:
      "I tipped $14 to get two gas station burritos delivered across the street.",
    ownerPhone: "+1 555-0166",
    ownerHash: hashSenderId("seed-case-1103"),
    friendName: "Sam",
    witnessCode: "JOIN SR-1103",
    witnessVerified: true,
    witnessJoinedAt: new Date(now - 2.7 * hour).toISOString(),
    status: "LEAKED",
    resolvedAt: new Date(now - 2 * hour).toISOString(),
    friendBetrayalText: [
      "[Alert for Witness Sam · Case SR-1103]",
      'Your friend failed "Zero DoorDash for 24 hours" (NUCLEAR pact).',
      'Unsealed confession: "I tipped $14 to get two gas station burritos delivered across the street."',
      "Attached: Rudolph's 8-bar diss tape. Do not let them live this down.",
    ].join("\n"),
    dissTrack: {
      title: 'COAL FOR "ZERO DOORDASH FOR 24"',
      bpm: 92,
      bars: [
        'Clock hit zero on "Zero DoorDash for 24 hours", grease stain right on the sleeve,',
        "Swore you would cook real pasta, folded faster than Sam would believe.",
        "North Pole wiretap never blinks, Rudolph bounced the beat for Sam,",
        "You paid delivery fees on microwave foil and called it a meal plan.",
        "Unsealed the envelope clean, read the secret right out of your file:",
        '"I tipped $14 to get two gas station burritos delivered across the street", sent down the dial.',
        "No chimney, no mercy, just bells and a LEAKED stamp in red ink,",
        "Keep your next promise on time, before Sam shares this link.",
      ],
      summaryLine: "Confession unsealed for Sam. Diss tape live.",
      engine: "local-fallback",
    },
    receipt: {
      receiptNo: "NP-SR1103-LEAK",
      issuedAt: new Date(now - 2 * hour).toISOString(),
      verdict: "NAUGHTY",
      goal: "Zero DoorDash for 24 hours",
      heatLevel: "NUCLEAR",
      outcomeLine: "EXPOSED DIRECTLY TO SAM ON IMESSAGE",
      santaNote: "Deadline missed. Confession unsealed. Diss tape live.",
      engine: "local-fallback",
    },
    thread: [
      {
        id: "seed-1103-1",
        sender: "santa",
        text: 'Case SR-1103 sealed (NUCLEAR). Goal: "Zero DoorDash for 24 hours" (60m). Text photo proof before zero, or Sam gets the unsealed confession and Rudolph\'s diss track.',
        timestamp: new Date(now - 3 * hour).toISOString(),
      },
      {
        id: "seed-1103-2",
        sender: "friend_alert",
        text: [
          "[Alert for Witness Sam · Case SR-1103]",
          'Your friend failed "Zero DoorDash for 24 hours" (NUCLEAR pact).',
          'Unsealed confession: "I tipped $14 to get two gas station burritos delivered across the street."',
          "Attached: Rudolph's 8-bar diss tape. Do not let them live this down.",
        ].join("\n"),
        timestamp: new Date(now - 2 * hour).toISOString(),
      },
    ],
    seeded: true,
  };

  const seededRawTurns: TurnRecord[] = [
    {
      id: "turn-seed-3",
      timestamp: new Date(now - 2 * hour).toISOString(),
      channel: "linq",
      senderHash: case3.ownerHash,
      inboundRaw: "FAIL",
      outboundRaw:
        'Case SR-1103 LEAKED. Alerted witness Sam. Confession leaked: "I tipped $14 to get two gas station burritos delivered across the street." Dossier: /ransom/SR-1103',
      ransomId: "SR-1103",
      action: "FAIL",
      sensitiveNames: ["Sam"],
      sensitiveSnippets: [case3.confession],
    },
    {
      id: "turn-seed-2",
      timestamp: new Date(now - 4.3 * hour).toISOString(),
      channel: "linq",
      senderHash: case2.ownerHash,
      inboundRaw: "PROOF Strava 5.04 km screenshot in pouring rain.",
      outboundRaw:
        "Case SR-1087 CLEARED. Confession stayed sealed. Dossier: /ransom/SR-1087",
      ransomId: "SR-1087",
      action: "PROOF",
      sensitiveNames: ["Devon"],
      sensitiveSnippets: [case2.confession],
    },
    {
      id: "turn-seed-1",
      timestamp: new Date(now - 9 * hour).toISOString(),
      channel: "linq",
      senderHash: case1.ownerHash,
      inboundRaw: "START",
      outboundRaw:
        "North Pole Ransom Desk. Tell me your goal, deadline, and the secret you are risking if you flake. Or reply DEMO.",
      action: "START",
    },
  ];

  return {
    ransoms: [case3, case2, case1],
    turns: seededRawTurns.map(toRedactedTurn),
  };
}

const globalStore = globalThis as unknown as {
  __santasRansomRedisFallbackState?: PersistedState;
  __santasRansomSeedCache?: { ransoms: RansomCase[]; turns: RedactedTurn[] };
};

function getSeededData(): { ransoms: RansomCase[]; turns: RedactedTurn[] } {
  if (!globalStore.__santasRansomSeedCache) {
    globalStore.__santasRansomSeedCache = buildSeededData();
  }
  return globalStore.__santasRansomSeedCache;
}

function createFreshLocalState(): PersistedState {
  const seeded = getSeededData();
  return {
    ransoms: seeded.ransoms.map((r) => ({ ...r, thread: [...r.thread] })),
    turns: [...seeded.turns],
    visits: 0,
    uniqueSenders: [],
    activeBySender: {},
    seenEvents: {},
    counter: 2040,
  };
}

function loadLocalState(): PersistedState {
  if (globalStore.__santasRansomRedisFallbackState) {
    return globalStore.__santasRansomRedisFallbackState;
  }

  try {
    if (existsSync(DATA_FILE)) {
      const raw = readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const validShape =
        Array.isArray(parsed.ransoms) &&
        Array.isArray(parsed.turns) &&
        parsed.ransoms.every((r) => typeof r.heatLevel === "string");
      if (validShape) {
        const hydrated: PersistedState = {
          ransoms: parsed.ransoms!,
          turns: parsed.turns!.map((t) =>
            "inbound" in t ? (t as RedactedTurn) : toRedactedTurn(t as TurnRecord)
          ),
          visits: Number(parsed.visits) || 0,
          uniqueSenders: Array.isArray(parsed.uniqueSenders)
            ? parsed.uniqueSenders
            : [],
          activeBySender:
            parsed.activeBySender && typeof parsed.activeBySender === "object"
              ? parsed.activeBySender
              : {},
          seenEvents:
            parsed.seenEvents &&
            !Array.isArray(parsed.seenEvents) &&
            typeof parsed.seenEvents === "object"
              ? parsed.seenEvents
              : {},
          counter: Number(parsed.counter) || 2040,
        };
        globalStore.__santasRansomRedisFallbackState = hydrated;
        return hydrated;
      }
    }
  } catch {
    // Ignore stale or unreadable local cache
  }

  const fresh = createFreshLocalState();
  globalStore.__santasRansomRedisFallbackState = fresh;
  saveLocalState(fresh);
  return fresh;
}

function saveLocalState(state: PersistedState): void {
  if (!diskWritable) return;
  try {
    if (!existsSync(DATA_DIR)) {
      mkdirSync(DATA_DIR, { recursive: true });
    }
    writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    diskWritable = false;
  }
}

async function saveRansomRecord(ransom: RansomCase): Promise<void> {
  if (getRedisConfig()) {
    const key = `${REDIS_KEYS.casePrefix}${ransom.id.toUpperCase()}`;
    const serialized = serializeCaseForRedis(ransom);
    const cmds: Array<Array<string | number>> = [["SET", key, serialized]];
    if (ransom.status === "LOCKED" && ransom.ownerHash) {
      const active: ActiveSenderMapping = {
        ransomId: ransom.id.toUpperCase(),
        chatId: ransom.ownerChatId,
        updatedAt: new Date().toISOString(),
      };
      cmds.push([
        "SET",
        `${REDIS_KEYS.activePrefix}${ransom.ownerHash}`,
        JSON.stringify(active),
        "EX",
        ACTIVE_SENDER_TTL_SECONDS,
      ]);
    }
    const pipe = await redisPipeline(cmds);
    if (pipe.ok) return;
  }

  const state = loadLocalState();
  const idx = state.ransoms.findIndex(
    (r) => r.id.toUpperCase() === ransom.id.toUpperCase()
  );
  if (idx >= 0) {
    state.ransoms[idx] = ransom;
  } else {
    state.ransoms.unshift(ransom);
  }
  if (ransom.status === "LOCKED" && ransom.ownerHash) {
    state.activeBySender[ransom.ownerHash] = {
      ransomId: ransom.id.toUpperCase(),
      chatId: ransom.ownerChatId,
      updatedAt: new Date().toISOString(),
    };
  }
  saveLocalState(state);
}

/**
 * Atomically claims a Linq webhook event_id with a 1-hour TTL.
 * Returns true if this Lambda is the first to process it, false if it is a duplicate.
 */
export async function claimWebhookEvent(eventId: string): Promise<boolean> {
  const cleanId = eventId.trim();
  if (!cleanId) return true;

  if (getRedisConfig()) {
    const res = await redisCommand<string | null>([
      "SET",
      `${REDIS_KEYS.webhookPrefix}${cleanId}`,
      "1",
      "EX",
      WEBHOOK_TTL_SECONDS,
      "NX",
    ]);
    if (res.ok) {
      return res.result === "OK";
    }
  }

  const state = loadLocalState();
  const now = Date.now();
  const existingExp = state.seenEvents[cleanId];
  if (existingExp && existingExp > now) {
    return false;
  }

  state.seenEvents[cleanId] = now + WEBHOOK_TTL_SECONDS * 1000;
  // Prune expired entries when map grows
  const keys = Object.keys(state.seenEvents);
  if (keys.length > 500) {
    for (const k of keys) {
      if (state.seenEvents[k] <= now) {
        delete state.seenEvents[k];
      }
    }
  }
  saveLocalState(state);
  return true;
}

export async function hasSeenWebhookEvent(eventId: string): Promise<boolean> {
  const cleanId = eventId.trim();
  if (!cleanId) return false;

  if (getRedisConfig()) {
    const res = await redisCommand<string | null>([
      "GET",
      `${REDIS_KEYS.webhookPrefix}${cleanId}`,
    ]);
    if (res.ok) return res.result !== null;
  }

  const state = loadLocalState();
  const exp = state.seenEvents[cleanId];
  return Boolean(exp && exp > Date.now());
}

export async function markWebhookEventSeen(eventId: string): Promise<void> {
  const cleanId = eventId.trim();
  if (!cleanId) return;

  if (getRedisConfig()) {
    const res = await redisCommand([
      "SET",
      `${REDIS_KEYS.webhookPrefix}${cleanId}`,
      "1",
      "EX",
      WEBHOOK_TTL_SECONDS,
    ]);
    if (res.ok) return;
  }

  const state = loadLocalState();
  state.seenEvents[cleanId] = Date.now() + WEBHOOK_TTL_SECONDS * 1000;
  saveLocalState(state);
}

export async function getCounts(): Promise<StoreCounts> {
  if (getRedisConfig()) {
    const pipe = await redisPipeline([
      ["GET", REDIS_KEYS.visits],
      ["SCARD", REDIS_KEYS.sendersSet],
    ]);
    if (pipe.ok) {
      return {
        visits: Number(pipe.results[0]) || 0,
        uniqueSenders: Number(pipe.results[1]) || 0,
      };
    }
  }

  const state = loadLocalState();
  return {
    visits: state.visits,
    uniqueSenders: state.uniqueSenders.length,
  };
}

export async function incrementVisits(): Promise<StoreCounts> {
  if (getRedisConfig()) {
    const pipe = await redisPipeline([
      ["INCR", REDIS_KEYS.visits],
      ["SCARD", REDIS_KEYS.sendersSet],
    ]);
    if (pipe.ok) {
      return {
        visits: Number(pipe.results[0]) || 0,
        uniqueSenders: Number(pipe.results[1]) || 0,
      };
    }
  }

  const state = loadLocalState();
  state.visits += 1;
  saveLocalState(state);
  return {
    visits: state.visits,
    uniqueSenders: state.uniqueSenders.length,
  };
}

export async function registerSender(senderHash: string): Promise<StoreCounts> {
  if (getRedisConfig()) {
    const pipe = await redisPipeline([
      ["SADD", REDIS_KEYS.sendersSet, senderHash],
      ["GET", REDIS_KEYS.visits],
      ["SCARD", REDIS_KEYS.sendersSet],
    ]);
    if (pipe.ok) {
      return {
        visits: Number(pipe.results[1]) || 0,
        uniqueSenders: Number(pipe.results[2]) || 0,
      };
    }
  }

  const state = loadLocalState();
  if (!state.uniqueSenders.includes(senderHash)) {
    state.uniqueSenders.push(senderHash);
    saveLocalState(state);
  }
  return {
    visits: state.visits,
    uniqueSenders: state.uniqueSenders.length,
  };
}

export async function listPublicRansoms(): Promise<PublicRansomCase[]> {
  if (getRedisConfig()) {
    const idsRes = await redisCommand<string[]>([
      "LRANGE",
      REDIS_KEYS.casesList,
      0,
      49,
    ]);
    if (idsRes.ok) {
      const seen = new Set<string>();
      const uniqueIds: string[] = [];
      for (const rawId of idsRes.result || []) {
        const up = String(rawId || "").trim().toUpperCase();
        if (up && !seen.has(up)) {
          seen.add(up);
          uniqueIds.push(up);
        }
      }

      const liveCases: RansomCase[] = [];
      if (uniqueIds.length > 0) {
        const mgetRes = await redisCommand<Array<string | null>>([
          "MGET",
          ...uniqueIds.map((id) => `${REDIS_KEYS.casePrefix}${id}`),
        ]);
        if (mgetRes.ok && Array.isArray(mgetRes.result)) {
          for (const raw of mgetRes.result) {
            const parsed = parseJsonSafe<RansomCase>(raw);
            if (parsed && parsed.id) {
              liveCases.push(parsed);
            }
          }
        }
      }

      const presentIds = new Set(liveCases.map((r) => r.id.toUpperCase()));
      const seeded = getSeededData().ransoms.filter(
        (r) => !presentIds.has(r.id.toUpperCase())
      );
      return [...liveCases, ...seeded].map(toPublicRansom);
    }
  }

  const state = loadLocalState();
  return state.ransoms.map(toPublicRansom);
}

function normalizeCaseId(rawId: string): string {
  let decoded = rawId;
  try {
    decoded = decodeURIComponent(rawId);
  } catch {
    // Keep raw string if malformed URI sequence
  }
  return decoded
    .trim()
    .replace(/[^A-Za-z0-9-]+$/g, "")
    .toUpperCase();
}

export async function getRansomById(
  id: string
): Promise<RansomCase | undefined> {
  const target = normalizeCaseId(id);
  if (!target) return undefined;

  if (getRedisConfig()) {
    const res = await redisCommand<string | null>([
      "GET",
      `${REDIS_KEYS.casePrefix}${target}`,
    ]);
    if (res.ok) {
      const parsed = parseJsonSafe<RansomCase>(res.result);
      if (parsed) return parsed;
      const seeded = getSeededData().ransoms.find(
        (r) => r.id.toUpperCase() === target
      );
      return seeded ? { ...seeded, thread: [...seeded.thread] } : undefined;
    }
  }

  const state = loadLocalState();
  return state.ransoms.find((r) => r.id.toUpperCase() === target);
}

export async function getPublicRansomById(
  id: string
): Promise<PublicRansomCase | undefined> {
  const found = await getRansomById(id);
  return found ? toPublicRansom(found) : undefined;
}

export async function getLatestLockedForSender(
  senderHash: string
): Promise<RansomCase | undefined> {
  if (getRedisConfig()) {
    const activeRes = await redisCommand<string | null>([
      "GET",
      `${REDIS_KEYS.activePrefix}${senderHash}`,
    ]);
    if (activeRes.ok) {
      const mapping = parseJsonSafe<ActiveSenderMapping>(activeRes.result);
      if (mapping?.ransomId) {
        const direct = await getRansomById(mapping.ransomId);
        if (direct && direct.status === "LOCKED") {
          return direct;
        }
      }

      // Scan recent cases for this sender if mapping expired or rotated
      const idsRes = await redisCommand<string[]>([
        "LRANGE",
        REDIS_KEYS.casesList,
        0,
        29,
      ]);
      if (idsRes.ok && Array.isArray(idsRes.result) && idsRes.result.length > 0) {
        const uniqueIds = Array.from(
          new Set(idsRes.result.map((v) => String(v).trim().toUpperCase()))
        );
        const mgetRes = await redisCommand<Array<string | null>>([
          "MGET",
          ...uniqueIds.map((id) => `${REDIS_KEYS.casePrefix}${id}`),
        ]);
        if (mgetRes.ok && Array.isArray(mgetRes.result)) {
          for (const raw of mgetRes.result) {
            const parsed = parseJsonSafe<RansomCase>(raw);
            if (
              parsed &&
              parsed.ownerHash === senderHash &&
              parsed.status === "LOCKED"
            ) {
              return parsed;
            }
          }
        }
      }
      return undefined;
    }
  }

  const state = loadLocalState();
  const mapped = state.activeBySender[senderHash];
  if (mapped?.ransomId) {
    const direct = state.ransoms.find(
      (r) =>
        r.id.toUpperCase() === mapped.ransomId.toUpperCase() &&
        r.status === "LOCKED"
    );
    if (direct) return direct;
  }
  return state.ransoms.find(
    (r) => r.ownerHash === senderHash && r.status === "LOCKED"
  );
}

export async function attachWitnessToRansom(params: {
  ransomId: string;
  witnessChatId?: string;
  witnessLabel?: string;
}): Promise<RansomCase | null> {
  const ransom = await getRansomById(params.ransomId);
  if (!ransom) return null;

  ransom.witnessVerified = true;
  if (params.witnessChatId) {
    ransom.witnessChatId = params.witnessChatId;
  }
  if (params.witnessLabel && !isNamedFriend(ransom.friendName)) {
    ransom.friendName = normalizeFriendName(params.witnessLabel);
  }
  ransom.witnessJoinedAt = new Date().toISOString();
  const witnessDisplay = isNamedFriend(ransom.friendName)
    ? `Witness ${ransom.friendName}`
    : "Live witness";
  ransom.thread.push({
    id: `witness-${Date.now().toString(36)}`,
    sender: "santa",
    text: `${witnessDisplay} verified via ${ransom.witnessCode}. If you miss zero, they get the iMessage alert directly.`,
    timestamp: ransom.witnessJoinedAt,
  });

  await saveRansomRecord(ransom);
  return ransom;
}

export async function rehydrateRansomIfMissing(snapshot: {
  id: string;
  goal: string;
  deadlineMinutes: 1 | 15 | 60;
  createdAt: string;
  expiresAt: string;
  heatLevel?: HeatLevel;
  confession?: string;
  friendName: string;
  witnessCode?: string;
  witnessVerified?: boolean;
  ownerPhoneMasked?: string;
  thread?: RansomCase["thread"];
}): Promise<RansomCase> {
  const existing = await getRansomById(snapshot.id);
  if (existing) return existing;

  const id = snapshot.id.trim().toUpperCase();
  const goal = snapshot.goal.trim() || "Deadline pact";
  const heatLevel: HeatLevel =
    snapshot.heatLevel === "MILD" ||
    snapshot.heatLevel === "SPICY" ||
    snapshot.heatLevel === "NUCLEAR"
      ? snapshot.heatLevel
      : "SPICY";
  const friendName = normalizeFriendName(snapshot.friendName);
  const ownerHash = hashSenderId(`rehydrated-${id}`);
  const witnessCode = snapshot.witnessCode || `JOIN ${id}`;

  const thread =
    snapshot.thread && snapshot.thread.length > 0
      ? snapshot.thread
      : [
          sendCheckIn({
            ransomId: id,
            goal,
            heatLevel,
            deadlineMinutes: snapshot.deadlineMinutes || 15,
            friendName,
            witnessCode,
          }),
        ];

  const restored: RansomCase = {
    id,
    goal,
    deadlineMinutes: snapshot.deadlineMinutes || 15,
    createdAt: snapshot.createdAt || new Date().toISOString(),
    expiresAt:
      snapshot.expiresAt ||
      new Date(
        Date.now() + (snapshot.deadlineMinutes || 15) * 60 * 1000
      ).toISOString(),
    heatLevel,
    confession:
      snapshot.confession?.trim() ||
      "I still debug with console.log and tell everyone I'm senior",
    ownerPhone: snapshot.ownerPhoneMasked || "+1 555-0188",
    ownerHash,
    friendName,
    witnessCode,
    witnessVerified: Boolean(snapshot.witnessVerified),
    status: "LOCKED",
    thread,
  };

  if (getRedisConfig()) {
    const serialized = serializeCaseForRedis(restored);
    const pipe = await redisPipeline([
      ["SET", `${REDIS_KEYS.casePrefix}${id}`, serialized],
      ["LREM", REDIS_KEYS.casesList, 0, id],
      ["LPUSH", REDIS_KEYS.casesList, id],
      ["LTRIM", REDIS_KEYS.casesList, 0, MAX_REDIS_CASES - 1],
    ]);
    if (pipe.ok) return restored;
  }

  const state = loadLocalState();
  state.ransoms.unshift(restored);
  saveLocalState(state);
  return restored;
}

export async function createRansom(input: CreateRansomInput): Promise<{
  ransom: RansomCase;
  publicRansom: PublicRansomCase;
  counts: StoreCounts;
}> {
  let nextNum = 2041;
  const usingRedis = Boolean(getRedisConfig());

  if (usingRedis) {
    const counterPipe = await redisPipeline([
      ["SET", REDIS_KEYS.counter, 2040, "NX"],
      ["INCR", REDIS_KEYS.counter],
    ]);
    if (counterPipe.ok) {
      const val = Number(counterPipe.results[1]);
      if (Number.isFinite(val) && val > 0) {
        nextNum = val;
      }
    } else {
      const state = loadLocalState();
      state.counter += 1;
      nextNum = state.counter;
    }
  } else {
    const state = loadLocalState();
    state.counter += 1;
    nextNum = state.counter;
  }

  const id = `SR-${nextNum}`;
  const witnessCode = `JOIN ${id}`;
  const createdMs = Date.now();
  const deadlineMinutes = input.deadlineMinutes;
  const expiresMs = createdMs + deadlineMinutes * 60 * 1000;
  const ownerPhone = input.ownerPhone?.trim() || "web-builder";
  const ownerHash = hashSenderId(ownerPhone);
  const friendName = normalizeFriendName(input.friendName);

  const openingCheckIn = sendCheckIn({
    ransomId: id,
    goal: input.goal,
    heatLevel: input.heatLevel,
    deadlineMinutes,
    friendName,
    witnessCode,
  });

  const ransom: RansomCase = {
    id,
    goal: input.goal.trim(),
    deadlineMinutes,
    createdAt: new Date(createdMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    heatLevel: input.heatLevel,
    confession: input.confession.trim(),
    confessionImageDataUrl: input.confessionImageDataUrl,
    ownerPhone,
    ownerHash,
    ownerChatId: input.ownerChatId,
    friendName,
    witnessCode,
    witnessVerified: false,
    status: "LOCKED",
    thread: [openingCheckIn],
  };

  if (usingRedis) {
    const serialized = serializeCaseForRedis(ransom);
    const active: ActiveSenderMapping = {
      ransomId: id,
      chatId: input.ownerChatId,
      updatedAt: ransom.createdAt,
    };
    const pipe = await redisPipeline([
      ["SET", `${REDIS_KEYS.casePrefix}${id}`, serialized],
      ["LPUSH", REDIS_KEYS.casesList, id],
      ["LTRIM", REDIS_KEYS.casesList, 0, MAX_REDIS_CASES - 1],
      [
        "SET",
        `${REDIS_KEYS.activePrefix}${ownerHash}`,
        JSON.stringify(active),
        "EX",
        ACTIVE_SENDER_TTL_SECONDS,
      ],
      ["SADD", REDIS_KEYS.sendersSet, ownerHash],
      ["GET", REDIS_KEYS.visits],
      ["SCARD", REDIS_KEYS.sendersSet],
    ]);
    if (pipe.ok) {
      return {
        ransom,
        publicRansom: toPublicRansom(ransom),
        counts: {
          visits: Number(pipe.results[5]) || 0,
          uniqueSenders: Number(pipe.results[6]) || 0,
        },
      };
    }
  }

  const state = loadLocalState();
  state.ransoms.unshift(ransom);
  state.activeBySender[ownerHash] = {
    ransomId: id,
    chatId: input.ownerChatId,
    updatedAt: ransom.createdAt,
  };
  if (!state.uniqueSenders.includes(ownerHash)) {
    state.uniqueSenders.push(ownerHash);
  }
  saveLocalState(state);

  return {
    ransom,
    publicRansom: toPublicRansom(ransom),
    counts: {
      visits: state.visits,
      uniqueSenders: state.uniqueSenders.length,
    },
  };
}

async function clearActiveSenderIfMatching(
  ownerHash: string,
  ransomId: string
): Promise<void> {
  if (!ownerHash) return;

  if (getRedisConfig()) {
    const res = await redisCommand<string | null>([
      "GET",
      `${REDIS_KEYS.activePrefix}${ownerHash}`,
    ]);
    if (res.ok) {
      const mapping = parseJsonSafe<ActiveSenderMapping>(res.result);
      if (mapping?.ransomId?.toUpperCase() === ransomId.toUpperCase()) {
        await redisCommand(["DEL", `${REDIS_KEYS.activePrefix}${ownerHash}`]);
      }
      return;
    }
  }

  const state = loadLocalState();
  if (
    state.activeBySender[ownerHash]?.ransomId?.toUpperCase() ===
    ransomId.toUpperCase()
  ) {
    delete state.activeBySender[ownerHash];
    saveLocalState(state);
  }
}

export async function resolveProofOnRansom(
  id: string,
  params: {
    proofCaption?: string;
    proofImageDataUrl?: string;
    precomputedCheck?: ProofCheckResult;
  }
): Promise<RansomCase | null> {
  const ransom = await getRansomById(id);
  if (!ransom) return null;
  if (ransom.status !== "LOCKED") return ransom;

  const hasImage = Boolean(params.proofImageDataUrl);
  const userMsg = receivePhotoProof({
    caption: params.proofCaption,
    hasImage,
  });

  const check =
    params.precomputedCheck ||
    (await evaluateProofWithShelled({
      goal: ransom.goal,
      heatLevel: ransom.heatLevel,
      proofCaption: params.proofCaption,
      hasImage,
    }));

  ransom.proofImageDataUrl = params.proofImageDataUrl;
  ransom.proofCaption =
    params.proofCaption?.trim() ||
    (hasImage ? "Photo proof submitted." : "Text proof submitted.");
  ransom.proofResult = check;

  if (check.passed) {
    ransom.status = "CLEARED";
    ransom.resolvedAt = new Date().toISOString();
    ransom.receipt = buildNaughtyReceipt({
      ransomId: ransom.id,
      verdict: "NICE",
      goal: ransom.goal,
      heatLevel: ransom.heatLevel,
      friendName: ransom.friendName,
      witnessVerified: ransom.witnessVerified,
      santaNote: check.santaReply,
      engine: check.engine,
    });
  }

  ransom.thread.push(userMsg, {
    id: `santa-chk-${Date.now().toString(36)}`,
    sender: "santa",
    text: check.santaReply,
    timestamp: check.checkedAt,
  });

  await saveRansomRecord(ransom);
  if (check.passed) {
    await clearActiveSenderIfMatching(ransom.ownerHash, ransom.id);
  }
  return ransom;
}

export async function failRansom(
  id: string,
  precomputedDissTrack?: DissTrack
): Promise<RansomCase | null> {
  const ransom = await getRansomById(id);
  if (!ransom) return null;
  if (ransom.status !== "LOCKED") return ransom;

  const dissTrack =
    precomputedDissTrack ||
    (await generateDissTrackWithShelled({
      goal: ransom.goal,
      heatLevel: ransom.heatLevel,
      confession: ransom.confession,
      friendName: ransom.friendName,
    }));

  const betrayal = sendFriendBetrayalAlert({
    ransomId: ransom.id,
    friendName: ransom.friendName,
    witnessVerified: ransom.witnessVerified,
    goal: ransom.goal,
    heatLevel: ransom.heatLevel,
    confession: ransom.confession,
  });

  ransom.status = "LEAKED";
  ransom.dissTrack = dissTrack;
  ransom.friendBetrayalText = betrayal.alertText;
  ransom.resolvedAt = new Date().toISOString();
  ransom.receipt = buildNaughtyReceipt({
    ransomId: ransom.id,
    verdict: "NAUGHTY",
    goal: ransom.goal,
    heatLevel: ransom.heatLevel,
    friendName: ransom.friendName,
    witnessVerified: ransom.witnessVerified,
    santaNote: dissTrack.summaryLine,
    engine: dissTrack.engine,
  });

  const named = isNamedFriend(ransom.friendName);
  const dispatchNote = ransom.witnessVerified
    ? named
      ? `Clock expired on "${ransom.goal}". Exposed directly to witness ${ransom.friendName} on iMessage. Diss track live.`
      : `Clock expired on "${ransom.goal}". Exposed directly to your verified witness on iMessage. Diss track live.`
    : named
    ? `Clock expired on "${ransom.goal}". Confession unsealed publicly and diss track live (ready to forward to ${ransom.friendName}).`
    : `Clock expired on "${ransom.goal}". Confession unsealed publicly and diss track live (ready to forward to a friend).`;

  ransom.thread.push(
    {
      id: `santa-fail-${Date.now().toString(36)}`,
      sender: "santa",
      text: dispatchNote,
      timestamp: ransom.resolvedAt,
    },
    betrayal.threadMessage
  );

  await saveRansomRecord(ransom);
  await clearActiveSenderIfMatching(ransom.ownerHash, ransom.id);
  return ransom;
}

export async function appendTurn(
  turn: Omit<TurnRecord, "id" | "timestamp">
): Promise<RedactedTurn> {
  const full: TurnRecord = {
    ...turn,
    id: `turn-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  const redacted = toRedactedTurn(full);

  if (getRedisConfig()) {
    const pipe = await redisPipeline([
      ["LPUSH", REDIS_KEYS.turnsList, JSON.stringify(redacted)],
      ["LTRIM", REDIS_KEYS.turnsList, 0, MAX_REDIS_TURNS - 1],
    ]);
    if (pipe.ok) {
      return redacted;
    }
  }

  const state = loadLocalState();
  state.turns.unshift(redacted);
  if (state.turns.length > MAX_REDIS_TURNS) {
    state.turns = state.turns.slice(0, MAX_REDIS_TURNS);
  }
  saveLocalState(state);
  return redacted;
}

export async function getRecentRedactedTurns(
  limit = 5
): Promise<RedactedTurn[]> {
  if (getRedisConfig()) {
    const res = await redisCommand<string[]>([
      "LRANGE",
      REDIS_KEYS.turnsList,
      0,
      Math.max(0, limit - 1),
    ]);
    if (res.ok) {
      const liveTurns = (res.result || [])
        .map((raw) => parseJsonSafe<RedactedTurn>(raw))
        .filter((t): t is RedactedTurn => Boolean(t && t.id));

      if (liveTurns.length >= limit) {
        return liveTurns.slice(0, limit);
      }

      const seen = new Set(liveTurns.map((t) => t.id));
      const seededPad = getSeededData().turns.filter((t) => !seen.has(t.id));
      return [...liveTurns, ...seededPad].slice(0, limit);
    }
  }

  const state = loadLocalState();
  return state.turns.slice(0, limit);
}
