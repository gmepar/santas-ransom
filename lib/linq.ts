import { createHmac, timingSafeEqual } from "node:crypto";
import { hashSenderId, isNamedFriend } from "./redact";
import type { HeatLevel, ThreadMessage } from "./types";

const PLACEHOLDER_LINQ_NUMBER = "+15550100000";

export function getPublicLinqNumber(): string {
  return (process.env.NEXT_PUBLIC_LINQ_NUMBER || PLACEHOLDER_LINQ_NUMBER).trim();
}

export function isLiveLinqConfigured(): boolean {
  const num = getPublicLinqNumber();
  return Boolean(num && num !== PLACEHOLDER_LINQ_NUMBER);
}

export function buildSmsStartHref(body = "START"): string {
  const clean = getPublicLinqNumber().replace(/[^\d+]/g, "");
  return `sms:${clean}?&body=${encodeURIComponent(body)}`;
}

function makeMsgId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function sendCheckIn(params: {
  ransomId: string;
  goal: string;
  heatLevel: HeatLevel;
  deadlineMinutes: number;
  friendName: string;
  witnessCode: string;
}): ThreadMessage {
  const unit =
    params.deadlineMinutes === 1
      ? "1 minute"
      : `${params.deadlineMinutes} minutes`;
  const targetWitness = isNamedFriend(params.friendName)
    ? params.friendName
    : "your friend";
  return {
    id: makeMsgId("santa"),
    sender: "santa",
    text: `Case ${params.ransomId} sealed (${params.heatLevel}). Goal: "${params.goal}". Clock: ${unit}. Send photo proof before zero, or ${targetWitness} gets your unsealed confession and Rudolph's diss track. Optional witness code: ${params.witnessCode}.`,
    timestamp: new Date().toISOString(),
  };
}

export function receivePhotoProof(params: {
  caption?: string;
  hasImage?: boolean;
}): ThreadMessage {
  const cleanCaption = params.caption?.trim();
  return {
    id: makeMsgId("user"),
    sender: "user",
    text: cleanCaption || "Sent photo proof before zero.",
    imageLabel: params.hasImage ? "PHOTO_PROOF.JPG" : undefined,
    timestamp: new Date().toISOString(),
  };
}

export function sendFriendBetrayalAlert(params: {
  ransomId: string;
  friendName: string;
  witnessVerified: boolean;
  goal: string;
  heatLevel: HeatLevel;
  confession: string;
}): { alertText: string; threadMessage: ThreadMessage } {
  const named = isNamedFriend(params.friendName);
  const header = params.witnessVerified
    ? named
      ? `[Live iMessage Dispatch -> Witness ${params.friendName} · Case ${params.ransomId}]`
      : `[Live iMessage Dispatch -> Live Witness · Case ${params.ransomId}]`
    : named
    ? `[Shareable Roast Slip for ${params.friendName} · Case ${params.ransomId}]`
    : `[Shareable Roast Slip · Case ${params.ransomId}]`;

  const alertText = [
    header,
    `Your friend flaked on "${params.goal}" (${params.heatLevel} pact).`,
    `Unsealed confession: "${params.confession}"`,
    `Attached: Rudolph's custom diss track. Do not let them live this down.`,
  ].join("\n");

  const threadMessage: ThreadMessage = {
    id: makeMsgId("betray"),
    sender: "friend_alert",
    text: alertText,
    timestamp: new Date().toISOString(),
  };

  return { alertText, threadMessage };
}

/**
 * Standard Webhooks verification for Linq Partner API v3.
 * Checks webhook-id, webhook-timestamp (300s replay guard), and whsec_ HMAC-SHA256 signature.
 */
export function verifyLinqWebhookSignature(params: {
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
  rawBody: string;
}): { valid: boolean; reason?: string } {
  const secret = process.env.LINQ_WEBHOOK_SECRET;
  if (!secret) {
    return { valid: true, reason: "demo-mode-no-secret" };
  }
  if (!params.webhookId || !params.webhookTimestamp || !params.webhookSignature) {
    return { valid: false, reason: "missing-webhook-headers" };
  }
  const ts = Number(params.webhookTimestamp);
  if (!Number.isFinite(ts)) {
    return { valid: false, reason: "invalid-timestamp" };
  }
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - ts);
  if (ageSec > 300) {
    return { valid: false, reason: "replay-window-exceeded" };
  }

  const keyBase64 = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = Buffer.from(keyBase64, "base64");
  const signedPayload = `${params.webhookId}.${params.webhookTimestamp}.${params.rawBody}`;
  const expected = createHmac("sha256", key)
    .update(signedPayload)
    .digest("base64");

  const candidates = params.webhookSignature
    .split(/\s+/)
    .map((part) => (part.startsWith("v1,") ? part.slice(3) : part))
    .filter(Boolean);

  const expectedBuf = Buffer.from(expected, "base64");
  for (const sig of candidates) {
    try {
      const sigBuf = Buffer.from(sig, "base64");
      if (
        sigBuf.length === expectedBuf.length &&
        timingSafeEqual(sigBuf, expectedBuf)
      ) {
        return { valid: true };
      }
    } catch {
      // Ignore malformed base64 candidate
    }
  }
  return { valid: false, reason: "signature-mismatch" };
}

/**
 * Sends a real outbound iMessage reply into an existing Linq v3 chat.id.
 * Only ever called on an active chat.id initiated by the user or verified witness (zero Error 2008).
 */
export async function sendLinqChatMessage(
  chatId: string,
  text: string
): Promise<{ ok: boolean; status?: number; skipped?: boolean }> {
  const apiKey = process.env.LINQ_API_KEY?.trim();
  if (!apiKey || !chatId.trim()) {
    return { ok: false, skipped: true };
  }

  try {
    const res = await fetch(
      `https://api.linqapp.com/api/partner/v3/chats/${encodeURIComponent(chatId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            parts: [{ type: "text", value: text }],
          },
        }),
        signal: AbortSignal.timeout(5000),
      }
    );
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  }
}

/**
 * Reports HMAC-SHA256 hashed Linq inbound senders to Merry Shipmas telemetry
 * when MS_INGEST_KEY is configured. Skips cleanly if unset.
 */
export async function reportLinqUserToMerryShipmas(
  rawSenderHandle: string
): Promise<void> {
  const ingestKey = process.env.MS_INGEST_KEY?.trim();
  if (!ingestKey) return;

  const projectId = process.env.MS_PROJECT_ID || "santa-s-ransom";
  const hashedPersonId = hashSenderId(rawSenderHandle, ingestKey);

  try {
    await fetch("https://app.merryshipmas.com/api/v1/public/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-MS-Ingest-Key": ingestKey,
      },
      body: JSON.stringify({
        project_id: projectId,
        channel: "linq",
        hashed_person_id: hashedPersonId,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Non-blocking telemetry
  }
}
