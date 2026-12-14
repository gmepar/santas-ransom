export type RansomStatus = "LOCKED" | "CLEARED" | "LEAKED";

export type DeadlineMinutes = 1 | 15 | 60;

export type MessageChannel = "web" | "linq";

export type ThreadSender = "santa" | "user" | "friend_alert";

export interface ThreadMessage {
  id: string;
  sender: ThreadSender;
  text: string;
  imageLabel?: string;
  timestamp: string;
}

export interface SolanaStakeIntent {
  mode: "devnet-mock" | "devnet-live";
  intentId: string;
  escrowPubkey: string;
  amountSol: number;
  payUrl: string;
  qrSvg: string;
  reference: string;
  createdAt: string;
}

export interface SolanaReceipt {
  mode: "devnet-mock" | "devnet-live";
  intentId: string;
  escrowPubkey: string;
  payUrl: string;
  txSignature: string;
  status: "LOCKED" | "REFUNDED" | "SLASHED";
  amountSol: number;
  recipientLabel: string;
  timestamp: string;
  explorerUrl: string;
}

export interface ProofCheckResult {
  verdict: "CLEARED" | "REJECTED";
  santaReply: string;
  confidence: number;
  engine: "shelled-ai" | "local-fallback";
  checkedAt: string;
}

export interface DissTrack {
  title: string;
  bpm: number;
  bars: string[];
  summaryLine: string;
  engine: "shelled-ai" | "local-fallback";
  audioUrl?: string;
}

export interface NaughtyReceipt {
  receiptNo: string;
  issuedAt: string;
  verdict: "NICE" | "NAUGHTY";
  goal: string;
  stakeSol: number;
  settlementLine: string;
  santaNote: string;
  engine: "shelled-ai" | "local-fallback";
}

export interface RansomCase {
  id: string;
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  createdAt: string;
  expiresAt: string;
  stakeSol: number;
  confession: string;
  confessionImageDataUrl?: string;
  ownerPhone: string;
  ownerHash: string;
  friendName: string;
  friendPhone: string;
  status: RansomStatus;
  solana: SolanaReceipt;
  thread: ThreadMessage[];
  proofImageDataUrl?: string;
  proofCaption?: string;
  proofResult?: ProofCheckResult;
  dissTrack?: DissTrack;
  receipt?: NaughtyReceipt;
  friendBetrayalText?: string;
  claimCode?: string;
  resolvedAt?: string;
  seeded?: boolean;
}

export interface PublicRansomCase {
  id: string;
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  createdAt: string;
  expiresAt: string;
  stakeSol: number;
  confessionRedacted: boolean;
  confession: string;
  confessionImageDataUrl?: string;
  ownerPhoneMasked: string;
  friendName: string;
  friendPhoneMasked: string;
  status: RansomStatus;
  solana: SolanaReceipt;
  thread: ThreadMessage[];
  proofImageDataUrl?: string;
  proofCaption?: string;
  proofResult?: ProofCheckResult;
  dissTrack?: DissTrack;
  receipt?: NaughtyReceipt;
  friendBetrayalText?: string;
  claimCode?: string;
  resolvedAt?: string;
  seeded?: boolean;
}

export type TurnAction = "START" | "CREATE" | "PROOF" | "FAIL" | "STATUS";

export interface TurnRecord {
  id: string;
  timestamp: string;
  channel: MessageChannel;
  senderHash: string;
  inboundRaw: string;
  outboundRaw: string;
  ransomId?: string;
  action: TurnAction;
  sensitiveNames?: string[];
  sensitiveSnippets?: string[];
}

export interface RedactedTurn {
  id: string;
  timestamp: string;
  channel: MessageChannel;
  senderTag: string;
  inbound: string;
  outbound: string;
  ransomId?: string;
  action: TurnAction;
}

export interface StoreCounts {
  visits: number;
  uniqueSenders: number;
}

export interface CreateRansomInput {
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  stakeSol: number;
  confession: string;
  confessionImageDataUrl?: string;
  ownerPhone: string;
  friendName: string;
  friendPhone: string;
  intentId?: string;
  channel?: MessageChannel;
}

export interface BrainRequest {
  message: string;
  sender?: string;
  channel?: MessageChannel;
  ransomId?: string;
  proofCaption?: string;
  proofImageDataUrl?: string;
}

export interface BrainResponse {
  ok: boolean;
  action: TurnAction;
  reply: string;
  ransomId?: string;
  dossierUrl?: string;
  status?: RansomStatus;
  ransom?: PublicRansomCase;
  counts: StoreCounts;
  turn: RedactedTurn;
}
