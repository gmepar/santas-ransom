import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  receivePhotoProof,
  sendCheckIn,
  sendFriendBetrayalAlert,
} from "./linq";
import { hashSenderId, toPublicRansom, toRedactedTurn } from "./redact";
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

interface PersistedState {
  ransoms: RansomCase[];
  turns: TurnRecord[];
  visits: number;
  uniqueSenders: string[];
  seenEvents: string[];
  counter: number;
}

const DATA_DIR =
  process.platform === "win32"
    ? join(tmpdir(), "santas-ransom")
    : "/tmp/santas-ransom";
const DATA_FILE = join(DATA_DIR, "store.json");
let diskWritable = true;

function createSeededState(): PersistedState {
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
      santaNote: "Zero photo proof received. Confession unsealed. Diss tape live.",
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
        'Verified 5.04 km in the rain. Reluctantly cleared. Your bumper sticker confession stays locked away. Dry your socks.',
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

  const seededTurns: TurnRecord[] = [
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
  ];

  return {
    ransoms: [case3, case2, case1],
    turns: seededTurns,
    visits: 0,
    uniqueSenders: [],
    seenEvents: [],
    counter: 2040,
  };
}

const globalStore = globalThis as unknown as {
  __santasRansomSocialState?: PersistedState;
};

function loadState(): PersistedState {
  if (globalStore.__santasRansomSocialState) {
    return globalStore.__santasRansomSocialState;
  }

  try {
    if (existsSync(DATA_FILE)) {
      const raw = readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as PersistedState;
      const validV2Shape =
        Array.isArray(parsed.ransoms) &&
        Array.isArray(parsed.turns) &&
        parsed.ransoms.every((r) => typeof r.heatLevel === "string");
      if (validV2Shape) {
        if (!Array.isArray(parsed.seenEvents)) parsed.seenEvents = [];
        globalStore.__santasRansomSocialState = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore stale or unreadable cache
  }

  const fresh = createSeededState();
  globalStore.__santasRansomSocialState = fresh;
  saveState(fresh);
  return fresh;
}

function saveState(state: PersistedState): void {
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

export function hasSeenWebhookEvent(eventId: string): boolean {
  const state = loadState();
  return state.seenEvents.includes(eventId);
}

export function markWebhookEventSeen(eventId: string): void {
  const state = loadState();
  if (!state.seenEvents.includes(eventId)) {
    state.seenEvents.push(eventId);
    if (state.seenEvents.length > 500) {
      state.seenEvents = state.seenEvents.slice(-500);
    }
    saveState(state);
  }
}

export function getCounts(): StoreCounts {
  const state = loadState();
  return {
    visits: state.visits,
    uniqueSenders: state.uniqueSenders.length,
  };
}

export function incrementVisits(): StoreCounts {
  const state = loadState();
  state.visits += 1;
  saveState(state);
  return getCounts();
}

export function registerSender(senderHash: string): StoreCounts {
  const state = loadState();
  if (!state.uniqueSenders.includes(senderHash)) {
    state.uniqueSenders.push(senderHash);
    saveState(state);
  }
  return getCounts();
}

export function listPublicRansoms(): PublicRansomCase[] {
  const state = loadState();
  return state.ransoms.map(toPublicRansom);
}

export function getRansomById(id: string): RansomCase | undefined {
  const state = loadState();
  const target = id.trim().toUpperCase();
  return state.ransoms.find((r) => r.id.toUpperCase() === target);
}

export function getPublicRansomById(id: string): PublicRansomCase | undefined {
  const found = getRansomById(id);
  return found ? toPublicRansom(found) : undefined;
}

export function getLatestLockedForSender(
  senderHash: string
): RansomCase | undefined {
  const state = loadState();
  return (
    state.ransoms.find(
      (r) => r.ownerHash === senderHash && r.status === "LOCKED"
    ) || state.ransoms.find((r) => r.status === "LOCKED")
  );
}

export function attachWitnessToRansom(params: {
  ransomId: string;
  witnessChatId?: string;
  witnessLabel?: string;
}): RansomCase | null {
  const state = loadState();
  const ransom = state.ransoms.find(
    (r) => r.id.toUpperCase() === params.ransomId.trim().toUpperCase()
  );
  if (!ransom) return null;

  ransom.witnessVerified = true;
  if (params.witnessChatId) {
    ransom.witnessChatId = params.witnessChatId;
  }
  if (params.witnessLabel && !ransom.friendName) {
    ransom.friendName = params.witnessLabel;
  }
  ransom.witnessJoinedAt = new Date().toISOString();
  ransom.thread.push({
    id: `witness-${Date.now().toString(36)}`,
    sender: "santa",
    text: `Witness ${ransom.friendName} verified via ${ransom.witnessCode}. If you miss zero, they get the iMessage alert directly.`,
    timestamp: ransom.witnessJoinedAt,
  });
  saveState(state);
  return ransom;
}

export function rehydrateRansomIfMissing(snapshot: {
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
}): RansomCase {
  const existing = getRansomById(snapshot.id);
  if (existing) return existing;

  const state = loadState();
  const id = snapshot.id.trim().toUpperCase();
  const goal = snapshot.goal.trim() || "Deadline pact";
  const heatLevel: HeatLevel =
    snapshot.heatLevel === "MILD" ||
    snapshot.heatLevel === "SPICY" ||
    snapshot.heatLevel === "NUCLEAR"
      ? snapshot.heatLevel
      : "SPICY";
  const friendName = snapshot.friendName.trim() || "Alex";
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

  state.ransoms.unshift(restored);
  saveState(state);
  return restored;
}

export function createRansom(input: CreateRansomInput): {
  ransom: RansomCase;
  publicRansom: PublicRansomCase;
  counts: StoreCounts;
} {
  const state = loadState();
  state.counter += 1;
  const id = `SR-${state.counter}`;
  const witnessCode = `JOIN ${id}`;
  const createdMs = Date.now();
  const deadlineMinutes = input.deadlineMinutes;
  const expiresMs = createdMs + deadlineMinutes * 60 * 1000;
  const ownerPhone = input.ownerPhone?.trim() || "web-builder";
  const ownerHash = hashSenderId(ownerPhone);

  const openingCheckIn = sendCheckIn({
    ransomId: id,
    goal: input.goal,
    heatLevel: input.heatLevel,
    deadlineMinutes,
    friendName: input.friendName,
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
    friendName: input.friendName.trim() || "Your Friend",
    witnessCode,
    witnessVerified: false,
    status: "LOCKED",
    thread: [openingCheckIn],
  };

  state.ransoms.unshift(ransom);
  if (!state.uniqueSenders.includes(ownerHash)) {
    state.uniqueSenders.push(ownerHash);
  }
  saveState(state);

  return {
    ransom,
    publicRansom: toPublicRansom(ransom),
    counts: getCounts(),
  };
}

export async function resolveProofOnRansom(
  id: string,
  params: {
    proofCaption?: string;
    proofImageDataUrl?: string;
    precomputedCheck?: ProofCheckResult;
  }
): Promise<RansomCase | null> {
  const state = loadState();
  const ransom = state.ransoms.find(
    (r) => r.id.toUpperCase() === id.trim().toUpperCase()
  );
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

  saveState(state);
  return ransom;
}

export async function failRansom(
  id: string,
  precomputedDissTrack?: DissTrack
): Promise<RansomCase | null> {
  const state = loadState();
  const ransom = state.ransoms.find(
    (r) => r.id.toUpperCase() === id.trim().toUpperCase()
  );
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

  const dispatchNote = ransom.witnessVerified
    ? `Clock expired on "${ransom.goal}". Exposed directly to witness ${ransom.friendName} on iMessage. Diss track live.`
    : `Clock expired on "${ransom.goal}". Confession unsealed publicly and diss track live (ready to forward to ${ransom.friendName}).`;

  ransom.thread.push(
    {
      id: `santa-fail-${Date.now().toString(36)}`,
      sender: "santa",
      text: dispatchNote,
      timestamp: ransom.resolvedAt,
    },
    betrayal.threadMessage
  );

  saveState(state);
  return ransom;
}

export function appendTurn(
  turn: Omit<TurnRecord, "id" | "timestamp">
): RedactedTurn {
  const state = loadState();
  const full: TurnRecord = {
    ...turn,
    id: `turn-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  state.turns.push(full);
  if (state.turns.length > 50) {
    state.turns = state.turns.slice(-50);
  }
  saveState(state);
  return toRedactedTurn(full);
}

export function getRecentRedactedTurns(limit = 5): RedactedTurn[] {
  const state = loadState();
  return state.turns
    .slice(-limit)
    .reverse()
    .map(toRedactedTurn);
}
