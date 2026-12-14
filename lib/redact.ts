import { createHmac } from "node:crypto";
import type {
  PublicRansomCase,
  RansomCase,
  RedactedTurn,
  TurnRecord,
} from "./types";

const HASH_SALT =
  process.env.MS_HASH_SALT ||
  process.env.MS_INGEST_KEY ||
  "santas-ransom-v1-dev-salt";

const GENERIC_FRIEND_LABELS = new Set([
  "",
  "a friend",
  "your friend",
  "friend",
  "everyone",
  "everybody",
  "anyone",
  "nobody",
  "none",
  "null",
  "n/a",
  "live witness",
  "your witness",
  "witness",
]);

export function isNamedFriend(name: string | null | undefined): boolean {
  if (!name) return false;
  const cleaned = name.trim().toLowerCase();
  return cleaned.length >= 2 && !GENERIC_FRIEND_LABELS.has(cleaned);
}

export function normalizeFriendName(name: string | null | undefined): string {
  if (!isNamedFriend(name)) return "a friend";
  return name!.trim().slice(0, 40);
}

export function hashSenderId(rawSender: string, customSecret?: string): string {
  const normalized = rawSender.trim().toLowerCase() || "anonymous-web-tester";
  const secret = customSecret || HASH_SALT;
  const digest = createHmac("sha256", secret)
    .update(normalized)
    .digest("hex")
    .slice(0, 24);
  return `u_${digest}`;
}

export function shortSenderTag(senderHash: string): string {
  if (senderHash.length <= 10) return senderHash;
  return `${senderHash.slice(0, 6)}...${senderHash.slice(-3)}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 4) {
    return `***-${digits.slice(-4)}`;
  }
  return "[REDACTED]";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactText(
  text: string,
  options?: { names?: string[]; snippets?: string[] }
): string {
  let out = text;

  // Mask emails
  out = out.replace(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    "[REDACTED]"
  );

  // Mask phone numbers while preserving last 4 digits only
  out = out.replace(/(?:\+?\d[\d\s().-]{5,}\d)/g, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length < 7) return match;
    return `***-${digits.slice(-4)}`;
  });

  // Mask explicit confession / friend fields
  out = out.replace(/(confession\s*[:=-]\s*)([^|\n]+)/gi, "$1[REDACTED]");
  out = out.replace(/(friend\s*[:=-]\s*)([^|\n]+)/gi, "$1[REDACTED]");
  out = out.replace(/(witness\s*[:=-]\s*)([^|\n]+)/gi, "$1[REDACTED]");
  out = out.replace(/(Confession leaked:\s*")([^"]+)(")/gi, "$1[REDACTED]$3");
  out = out.replace(/(Unsealed confession:\s*")([^"]+)(")/gi, "$1[REDACTED]$3");

  for (const snippet of options?.snippets ?? []) {
    const clean = snippet.trim();
    if (clean.length >= 6) {
      out = out.replace(new RegExp(escapeRegExp(clean), "gi"), "[REDACTED]");
    }
  }

  for (const name of options?.names ?? []) {
    const clean = name.trim();
    if (clean.length >= 2) {
      out = out.replace(
        new RegExp(`\\b${escapeRegExp(clean)}\\b`, "gi"),
        "[REDACTED]"
      );
    }
  }

  return out;
}

export function toRedactedTurn(record: TurnRecord): RedactedTurn {
  const opts = {
    names: record.sensitiveNames,
    snippets: record.sensitiveSnippets,
  };
  return {
    id: record.id,
    timestamp: record.timestamp,
    channel: record.channel,
    senderTag: shortSenderTag(record.senderHash),
    inbound: redactText(record.inboundRaw, opts),
    outbound: redactText(record.outboundRaw, opts),
    ransomId: record.ransomId,
    action: record.action,
  };
}

export function toPublicRansom(record: RansomCase): PublicRansomCase {
  const isLeaked = record.status === "LEAKED";
  return {
    id: record.id,
    goal: record.goal,
    deadlineMinutes: record.deadlineMinutes,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    heatLevel: record.heatLevel,
    confessionRedacted: !isLeaked,
    confession: isLeaked
      ? record.confession
      : "[SEALED UNTIL DEADLINE EXPIRES]",
    confessionImageDataUrl: isLeaked
      ? record.confessionImageDataUrl
      : undefined,
    ownerPhoneMasked: maskPhone(record.ownerPhone),
    friendName: record.friendName,
    witnessCode: record.witnessCode,
    witnessVerified: record.witnessVerified,
    witnessJoinedAt: record.witnessJoinedAt,
    status: record.status,
    thread: record.thread.map((msg) => ({
      ...msg,
      text: msg.text.replace(/(?:\+?\d[\d\s().-]{6,}\d)/g, (match) => {
        const digits = match.replace(/\D/g, "");
        return digits.length >= 7 ? `***-${digits.slice(-4)}` : match;
      }),
    })),
    proofImageDataUrl: record.proofImageDataUrl,
    proofCaption: record.proofCaption,
    proofResult: record.proofResult,
    dissTrack: record.dissTrack,
    receipt: record.receipt,
    friendBetrayalText: record.friendBetrayalText,
    resolvedAt: record.resolvedAt,
    seeded: record.seeded,
  };
}
