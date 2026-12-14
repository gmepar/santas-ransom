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
import { confirmEscrowLock, refundToUser, slashToFriend } from "./solana";
import type {
  CreateRansomInput,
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
    stakeSol: 0.25,
    confession:
      "I told my co-founder I was refactoring auth while playing Balatro for four hours.",
    ownerPhone: "+1 555-0112",
    ownerHash: hashSenderId("seed-case-1042"),
    friendName: "Maya",
    friendPhone: "+1 555-0148",
    status: "LEAKED",
    solana: {
      mode: "devnet-mock",
      intentId: "INT-SR1042AA",
      escrowPubkey: "SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX",
      payUrl:
        "solana:SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX?amount=0.25&label=Santas+Ransom",
      txSignature:
        "4xKp9vN2mR8qL5wB7cD3fG1hJ6kM9nP2qR5sT8uV1wX4yZ7aB3cD6eF9gH2jK5mN8",
      status: "SLASHED",
      amountSol: 0.25,
      recipientLabel: "Maya (Escrow Payout)",
      timestamp: new Date(now - 8 * hour).toISOString(),
      explorerUrl:
        "https://solscan.io/tx/4xKp9vN2mR8qL5wB7cD3fG1hJ6kM9nP2qR5sT8uV1wX4yZ7aB3cD6eF9gH2jK5mN8?cluster=devnet",
    },
    claimCode: "CLM-88K2NP",
    resolvedAt: new Date(now - 8 * hour).toISOString(),
    friendBetrayalText: [
      "[iMessage to Maya · ***-0148]",
      'Your friend failed "Ship v1 before 11 PM" on Case SR-1042.',
      "Payout: 0.25 SOL ready under claim code CLM-88K2NP.",
      'Unsealed confession: "I told my co-founder I was refactoring auth while playing Balatro for four hours."',
      "Attached: 1 custom diss track. Do not let them live this down.",
    ].join("\n"),
    dissTrack: {
      title: 'COAL FOR "SHIP V1 BEFORE 11"',
      bpm: 92,
      bars: [
        'Clock hit zero on "Ship v1 before 11 PM", not a single receipt in the thread,',
        "Staked 0.25 SOL with your chest out, then folded right back into bed.",
        "North Pole ledger never blinks, escrow just cleared to Maya,",
        "Told the Slack channel 'deep in auth' while drawing jokers like a pariah.",
        "Unsealed the envelope clean, read the line right out of your file:",
        '"I told my co-founder I was refactoring auth while playing Balatro for four hours", sent down the dial.',
        "No chimney, no mercy, just bells and a public stamp in red ink,",
        "Keep your next promise on time, or fund Maya's next dinner and drink.",
      ],
      summaryLine: "0.25 SOL slashed to Maya. Confession unsealed.",
      engine: "local-fallback",
    },
    receipt: {
      receiptNo: "NP-SR1042-SLH",
      issuedAt: new Date(now - 8 * hour).toISOString(),
      verdict: "NAUGHTY",
      goal: "Ship v1 before 11 PM",
      stakeSol: 0.25,
      settlementLine: "SLASHED 0.25 SOL TO MAYA",
      santaNote: "Zero proof received. Stake wired to Maya. Diss track released.",
      engine: "local-fallback",
    },
    thread: [
      {
        id: "seed-1042-1",
        sender: "santa",
        text: 'Case SR-1042 logged. 0.25 SOL locked on "Ship v1 before 11 PM". Clock: 60 minutes. Reply with photo proof before zero, or Maya gets the SOL, the confession, and the track.',
        timestamp: new Date(now - 9 * hour).toISOString(),
      },
      {
        id: "seed-1042-2",
        sender: "friend_alert",
        text: [
          "[iMessage to Maya · ***-0148]",
          'Your friend failed "Ship v1 before 11 PM" on Case SR-1042.',
          "Payout: 0.25 SOL ready under claim code CLM-88K2NP.",
          'Unsealed confession: "I told my co-founder I was refactoring auth while playing Balatro for four hours."',
          "Attached: 1 custom diss track. Do not let them live this down.",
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
    stakeSol: 0.15,
    confession:
      "I bought a marathon bumper sticker and never ran past a bus stop.",
    ownerPhone: "+1 555-0133",
    ownerHash: hashSenderId("seed-case-1087"),
    friendName: "Devon",
    friendPhone: "+1 555-0172",
    status: "CLEARED",
    solana: {
      mode: "devnet-mock",
      intentId: "INT-SR1087BB",
      escrowPubkey: "SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX",
      payUrl:
        "solana:SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX?amount=0.15&label=Santas+Ransom",
      txSignature:
        "2mR7pQ4nK9vL3wB8cD5fG2hJ7kM1nP4qR6sT9uV2wX5yZ8aB4cD7eF1gH3jK6mN9",
      status: "REFUNDED",
      amountSol: 0.15,
      recipientLabel: "Original Staker Wallet (Devnet Mock)",
      timestamp: new Date(now - 4.3 * hour).toISOString(),
      explorerUrl:
        "https://solscan.io/tx/2mR7pQ4nK9vL3wB8cD5fG2hJ7kM1nP4qR6sT9uV2wX5yZ8aB4cD7eF1gH3jK6mN9?cluster=devnet",
    },
    proofCaption: "Strava 5.04 km screenshot in pouring rain. Shoes ruined.",
    proofResult: {
      verdict: "CLEARED",
      santaReply:
        'Photo logged for "Run 5k in the rain". Reluctantly cleared. 0.15 SOL released back to your wallet. Dry your socks.',
      confidence: 0.96,
      engine: "local-fallback",
      checkedAt: new Date(now - 4.3 * hour).toISOString(),
    },
    receipt: {
      receiptNo: "NP-SR1087-CLR",
      issuedAt: new Date(now - 4.3 * hour).toISOString(),
      verdict: "NICE",
      goal: "Run 5k in the rain",
      stakeSol: 0.15,
      settlementLine: "REFUNDED 0.15 SOL TO STAKER",
      santaNote:
        'Photo logged for "Run 5k in the rain". Reluctantly cleared. 0.15 SOL released back to your wallet.',
      engine: "local-fallback",
    },
    resolvedAt: new Date(now - 4.3 * hour).toISOString(),
    thread: [
      {
        id: "seed-1087-1",
        sender: "santa",
        text: 'Case SR-1087 logged. 0.15 SOL locked on "Run 5k in the rain". Clock: 60 minutes. Reply with photo proof before zero, or Devon gets the SOL, the confession, and the track.',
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
        text: 'Photo logged for "Run 5k in the rain". Reluctantly cleared. 0.15 SOL released back to your wallet. Dry your socks.',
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
    stakeSol: 0.5,
    confession:
      "I tipped $14 to get two gas station burritos delivered across the street.",
    ownerPhone: "+1 555-0166",
    ownerHash: hashSenderId("seed-case-1103"),
    friendName: "Sam",
    friendPhone: "+1 555-0194",
    status: "LEAKED",
    solana: {
      mode: "devnet-mock",
      intentId: "INT-SR1103CC",
      escrowPubkey: "SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX",
      payUrl:
        "solana:SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX?amount=0.5&label=Santas+Ransom",
      txSignature:
        "7qR5nK2vL8mP4wB9cD1fG6hJ3kM8nP5qR2sT7uV4wX9yZ1aB6cD3eF8gH5jK2mN4",
      status: "SLASHED",
      amountSol: 0.5,
      recipientLabel: "Sam (Escrow Payout)",
      timestamp: new Date(now - 2 * hour).toISOString(),
      explorerUrl:
        "https://solscan.io/tx/7qR5nK2vL8mP4wB9cD1fG6hJ3kM8nP5qR2sT7uV4wX9yZ1aB6cD3eF8gH5jK2mN4?cluster=devnet",
    },
    claimCode: "CLM-44Q9RT",
    resolvedAt: new Date(now - 2 * hour).toISOString(),
    friendBetrayalText: [
      "[iMessage to Sam · ***-0194]",
      'Your friend failed "Zero DoorDash for 24 hours" on Case SR-1103.',
      "Payout: 0.5 SOL ready under claim code CLM-44Q9RT.",
      'Unsealed confession: "I tipped $14 to get two gas station burritos delivered across the street."',
      "Attached: 1 custom diss track. Do not let them live this down.",
    ].join("\n"),
    dissTrack: {
      title: 'COAL FOR "ZERO DOORDASH FOR 24"',
      bpm: 92,
      bars: [
        'Clock hit zero on "Zero DoorDash for 24 hours", grease stain right on the sleeve,',
        "Staked 0.5 SOL on cooking pasta, folded faster than you'd believe.",
        "North Pole ledger never blinks, escrow just cleared to Sam,",
        "You paid delivery fees on microwave foil and called it a meal plan.",
        "Unsealed the envelope clean, read the line right out of your file:",
        '"I tipped $14 to get two gas station burritos delivered across the street", sent down the dial.',
        "No chimney, no mercy, just bells and a public stamp in red ink,",
        "Keep your next promise on time, or fund Sam's next dinner and drink.",
      ],
      summaryLine: "0.5 SOL slashed to Sam. Confession unsealed.",
      engine: "local-fallback",
    },
    receipt: {
      receiptNo: "NP-SR1103-SLH",
      issuedAt: new Date(now - 2 * hour).toISOString(),
      verdict: "NAUGHTY",
      goal: "Zero DoorDash for 24 hours",
      stakeSol: 0.5,
      settlementLine: "SLASHED 0.5 SOL TO SAM",
      santaNote: "Deadline missed. 0.5 SOL routed to Sam. Confession unsealed.",
      engine: "local-fallback",
    },
    thread: [
      {
        id: "seed-1103-1",
        sender: "santa",
        text: 'Case SR-1103 logged. 0.5 SOL locked on "Zero DoorDash for 24 hours". Clock: 60 minutes. Reply with photo proof before zero, or Sam gets the SOL, the confession, and the track.',
        timestamp: new Date(now - 3 * hour).toISOString(),
      },
      {
        id: "seed-1103-2",
        sender: "friend_alert",
        text: [
          "[iMessage to Sam · ***-0194]",
          'Your friend failed "Zero DoorDash for 24 hours" on Case SR-1103.',
          "Payout: 0.5 SOL ready under claim code CLM-44Q9RT.",
          'Unsealed confession: "I tipped $14 to get two gas station burritos delivered across the street."',
          "Attached: 1 custom diss track. Do not let them live this down.",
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
        "North Pole Escrow Desk. State your pact: Goal | 1m/15m/1h | Stake SOL | Confession | Friend Name + Phone. Or send DEMO.",
      action: "START",
    },
    {
      id: "turn-seed-2",
      timestamp: new Date(now - 4.3 * hour).toISOString(),
      channel: "linq",
      senderHash: case2.ownerHash,
      inboundRaw: "PROOF Strava 5.04 km screenshot in pouring rain.",
      outboundRaw:
        'Case SR-1087 CLEARED. 0.15 SOL refunded. Dossier: /ransom/SR-1087',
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
        'Case SR-1103 LEAKED. 0.5 SOL sent to Sam (+1 555-0194). Confession leaked: "I tipped $14 to get two gas station burritos delivered across the street." Dossier: /ransom/SR-1103',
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
    counter: 2040,
  };
}

const globalStore = globalThis as unknown as {
  __santasRansomState?: PersistedState;
};

function loadState(): PersistedState {
  if (globalStore.__santasRansomState) {
    return globalStore.__santasRansomState;
  }

  try {
    if (existsSync(DATA_FILE)) {
      const raw = readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.ransoms) && Array.isArray(parsed.turns)) {
        globalStore.__santasRansomState = parsed;
        return parsed;
      }
    }
  } catch {
    // Read-only or corrupt disk cache; start cleanly from seeded state
  }

  const fresh = createSeededState();
  globalStore.__santasRansomState = fresh;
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
    // Switch cleanly to in-memory fallback on EROFS / read-only serverless runtimes
    diskWritable = false;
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

export function rehydrateRansomIfMissing(snapshot: {
  id: string;
  goal: string;
  deadlineMinutes: 1 | 15 | 60;
  createdAt: string;
  expiresAt: string;
  stakeSol: number;
  confession?: string;
  friendName: string;
  friendPhoneMasked?: string;
  ownerPhoneMasked?: string;
  solana?: RansomCase["solana"];
  thread?: RansomCase["thread"];
}): RansomCase {
  const existing = getRansomById(snapshot.id);
  if (existing) return existing;

  const state = loadState();
  const id = snapshot.id.trim().toUpperCase();
  const goal = snapshot.goal.trim() || "Deadline pact";
  const stakeSol = Math.min(10, Math.max(0.01, Number(snapshot.stakeSol) || 0.1));
  const friendName = snapshot.friendName.trim() || "Alex";
  const ownerHash = hashSenderId(`rehydrated-${id}`);

  const solana =
    snapshot.solana ||
    confirmEscrowLock({
      stakeSol,
      goal,
      ransomId: id,
    });

  const thread =
    snapshot.thread && snapshot.thread.length > 0
      ? snapshot.thread
      : [
          sendCheckIn({
            ransomId: id,
            toPhone: snapshot.ownerPhoneMasked || "+1 555-0188",
            goal,
            stakeSol,
            deadlineMinutes: snapshot.deadlineMinutes || 15,
            friendName,
          }),
        ];

  const restored: RansomCase = {
    id,
    goal,
    deadlineMinutes: snapshot.deadlineMinutes || 15,
    createdAt: snapshot.createdAt || new Date().toISOString(),
    expiresAt:
      snapshot.expiresAt ||
      new Date(Date.now() + (snapshot.deadlineMinutes || 15) * 60 * 1000).toISOString(),
    stakeSol,
    confession:
      snapshot.confession?.trim() ||
      "I still debug with console.log and tell everyone I'm senior",
    ownerPhone: snapshot.ownerPhoneMasked || "+1 555-0188",
    ownerHash,
    friendName,
    friendPhone: snapshot.friendPhoneMasked || "+1 555-0199",
    status: "LOCKED",
    solana,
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
  const createdMs = Date.now();
  const deadlineMinutes = input.deadlineMinutes;
  const expiresMs = createdMs + deadlineMinutes * 60 * 1000;
  const ownerHash = hashSenderId(input.ownerPhone || "web-builder");

  const solana = confirmEscrowLock({
    intentId: input.intentId,
    stakeSol: input.stakeSol,
    goal: input.goal,
    ransomId: id,
  });

  const openingCheckIn = sendCheckIn({
    ransomId: id,
    toPhone: input.ownerPhone,
    goal: input.goal,
    stakeSol: solana.amountSol,
    deadlineMinutes,
    friendName: input.friendName,
  });

  const ransom: RansomCase = {
    id,
    goal: input.goal.trim(),
    deadlineMinutes,
    createdAt: new Date(createdMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    stakeSol: solana.amountSol,
    confession: input.confession.trim(),
    confessionImageDataUrl: input.confessionImageDataUrl,
    ownerPhone: input.ownerPhone.trim(),
    ownerHash,
    friendName: input.friendName.trim(),
    friendPhone: input.friendPhone.trim(),
    status: "LOCKED",
    solana,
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

export async function passRansom(
  id: string,
  params: { proofCaption?: string; proofImageDataUrl?: string }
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
  const check = await evaluateProofWithShelled({
    goal: ransom.goal,
    stakeSol: ransom.stakeSol,
    proofCaption: params.proofCaption,
    hasImage,
  });

  ransom.status = "CLEARED";
  ransom.proofImageDataUrl = params.proofImageDataUrl;
  ransom.proofCaption =
    params.proofCaption?.trim() || "Photo proof received before zero.";
  ransom.proofResult = check;
  ransom.solana = refundToUser(ransom.solana);
  ransom.resolvedAt = new Date().toISOString();
  ransom.receipt = buildNaughtyReceipt({
    ransomId: ransom.id,
    verdict: "NICE",
    goal: ransom.goal,
    stakeSol: ransom.stakeSol,
    friendName: ransom.friendName,
    santaNote: check.santaReply,
    engine: check.engine,
  });

  ransom.thread.push(userMsg, {
    id: `santa-clr-${Date.now().toString(36)}`,
    sender: "santa",
    text: check.santaReply,
    timestamp: ransom.resolvedAt,
  });

  saveState(state);
  return ransom;
}

export async function failRansom(id: string): Promise<RansomCase | null> {
  const state = loadState();
  const ransom = state.ransoms.find(
    (r) => r.id.toUpperCase() === id.trim().toUpperCase()
  );
  if (!ransom) return null;
  if (ransom.status !== "LOCKED") return ransom;

  const slashed = slashToFriend(ransom.solana, ransom.friendName);
  const dissTrack = await generateDissTrackWithShelled({
    goal: ransom.goal,
    stakeSol: ransom.stakeSol,
    confession: ransom.confession,
    friendName: ransom.friendName,
  });
  const betrayal = sendFriendBetrayalAlert({
    ransomId: ransom.id,
    friendName: ransom.friendName,
    friendPhone: ransom.friendPhone,
    goal: ransom.goal,
    stakeSol: ransom.stakeSol,
    confession: ransom.confession,
    claimCode: slashed.claimCode,
  });

  ransom.status = "LEAKED";
  ransom.solana = slashed.receipt;
  ransom.claimCode = slashed.claimCode;
  ransom.dissTrack = dissTrack;
  ransom.friendBetrayalText = betrayal.alertText;
  ransom.resolvedAt = new Date().toISOString();
  ransom.receipt = buildNaughtyReceipt({
    ransomId: ransom.id,
    verdict: "NAUGHTY",
    goal: ransom.goal,
    stakeSol: ransom.stakeSol,
    friendName: ransom.friendName,
    santaNote: dissTrack.summaryLine,
    engine: dissTrack.engine,
  });

  ransom.thread.push(
    {
      id: `santa-fail-${Date.now().toString(36)}`,
      sender: "santa",
      text: `Clock expired on "${ransom.goal}". ${ransom.stakeSol} SOL slashed to ${ransom.friendName} (claim ${slashed.claimCode}). Confession unsealed. Track queued.`,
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
