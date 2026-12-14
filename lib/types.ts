export type RansomStatus = "LOCKED" | "CLEARED" | "LEAKED";

export type DeadlineMinutes = 1 | 15 | 60;

export type HeatLevel = "MILD" | "SPICY" | "NUCLEAR";

export type MessageChannel = "web" | "linq";

export type ThreadSender = "santa" | "user" | "friend_alert";

export interface ThreadMessage {
  id: string;
  sender: ThreadSender;
  text: string;
  imageLabel?: string;
  timestamp: string;
}

export interface ProofCheckResult {
  passed: boolean;
  verdict: "CLEARED" | "REJECTED";
  observed: string;
  santaReply: string;
  engine: "gemini-2.5-flash" | "shelled-ai" | "local-fallback";
  checkedAt: string;
}

export interface DissTrack {
  title: string;
  bpm: number;
  bars: string[];
  summaryLine: string;
  engine: "gemini-2.5-flash" | "shelled-ai" | "local-fallback";
  audioUrl?: string;
}

export interface NaughtyReceipt {
  receiptNo: string;
  issuedAt: string;
  verdict: "NICE" | "NAUGHTY";
  goal: string;
  heatLevel: HeatLevel;
  outcomeLine: string;
  santaNote: string;
  engine: "gemini-2.5-flash" | "shelled-ai" | "local-fallback";
}

export interface RansomCase {
  id: string;
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  createdAt: string;
  expiresAt: string;
  heatLevel: HeatLevel;
  confession: string;
  confessionImageDataUrl?: string;
  ownerPhone: string;
  ownerHash: string;
  ownerChatId?: string;
  friendName: string;
  witnessCode: string;
  witnessChatId?: string;
  witnessVerified: boolean;
  witnessJoinedAt?: string;
  status: RansomStatus;
  thread: ThreadMessage[];
  proofImageDataUrl?: string;
  proofCaption?: string;
  proofResult?: ProofCheckResult;
  dissTrack?: DissTrack;
  receipt?: NaughtyReceipt;
  friendBetrayalText?: string;
  resolvedAt?: string;
  seeded?: boolean;
}

export interface PublicRansomCase {
  id: string;
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  createdAt: string;
  expiresAt: string;
  heatLevel: HeatLevel;
  confessionRedacted: boolean;
  confession: string;
  confessionImageDataUrl?: string;
  ownerPhoneMasked: string;
  friendName: string;
  witnessCode: string;
  witnessVerified: boolean;
  witnessJoinedAt?: string;
  status: RansomStatus;
  thread: ThreadMessage[];
  proofImageDataUrl?: string;
  proofCaption?: string;
  proofResult?: ProofCheckResult;
  dissTrack?: DissTrack;
  receipt?: NaughtyReceipt;
  friendBetrayalText?: string;
  resolvedAt?: string;
  seeded?: boolean;
}

export type TurnAction =
  | "START"
  | "CREATE"
  | "JOIN"
  | "PROOF"
  | "FAIL"
  | "STATUS";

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
  heatLevel: HeatLevel;
  confession: string;
  confessionImageDataUrl?: string;
  ownerPhone?: string;
  ownerChatId?: string;
  friendName: string;
  channel?: MessageChannel;
}

export interface BrainRequest {
  message: string;
  sender?: string;
  channel?: MessageChannel;
  chatId?: string;
  ransomId?: string;
  proofCaption?: string;
  proofImageDataUrl?: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  mediaFilename?: string;
}

export interface BrainResponse {
  ok: boolean;
  action: TurnAction;
  reply: string;
  ransomId?: string;
  dossierUrl?: string;
  status?: RansomStatus;
  ransom?: PublicRansomCase;
  witnessAlert?: {
    chatId: string;
    text: string;
  };
  counts: StoreCounts;
  turn: RedactedTurn;
}
