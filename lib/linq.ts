import { createHmac, timingSafeEqual } from "node:crypto";
import { maskPhone } from "./redact";
import type { ThreadMessage } from "./types";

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
  toPhone: string;
  goal: string;
  stakeSol: number;
  deadlineMinutes: number;
  friendName: string;
}): ThreadMessage {
  const unit = params.deadlineMinutes === 1 ? "1 minute" : `${params.deadlineMinutes} minutes`;
  return {
    id: makeMsgId("santa"),
    sender: "santa",
    text: `Case ${params.ransomId} logged. ${params.stakeSol} SOL locked on "${params.goal}". Clock: ${unit}. Reply with photo proof before zero, or ${params.friendName} gets the SOL, the confession, and the track.`,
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
    text: cleanCaption || "Sent photo proof before the clock hit zero.",
    imageLabel: params.hasImage ? "PROOF_ATTACHMENT.JPG" : undefined,
    timestamp: new Date().toISOString(),
  };
}

export function sendFriendBetrayalAlert(params: {
  ransomId: string;
  friendName: string;
  friendPhone: string;
  goal: string;
  stakeSol: number;
  confession: string;
  claimCode: string;
}): { alertText: string; threadMessage: ThreadMessage } {
  const alertText = [
    `[iMessage to ${params.friendName} · ${maskPhone(params.friendPhone)}]`,
    `Your friend failed "${params.goal}" on Case ${params.ransomId}.`,
    `Payout: ${params.stakeSol} SOL ready under claim code ${params.claimCode}.`,
    `Unsealed confession: "${params.confession}"`,
    `Attached: 1 custom diss track. Do not let them live this down.`,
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
 * Standard Webhooks verification helper for v2 Linq webhook integration
 * Checks webhook-id, webhook-timestamp (300s replay window), and whsec_ HMAC-SHA256 signature.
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

  const expectedBuf = Buffer.from(expected, "utf8");
  for (const sig of candidates) {
    const sigBuf = Buffer.from(sig, "utf8");
    if (
      sigBuf.length === expectedBuf.length &&
      timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return { valid: true };
    }
  }
  return { valid: false, reason: "signature-mismatch" };
}

/**
 * Reports hashed Linq inbound senders to Merry Shipmas telemetry when MS_INGEST_KEY is set.
 * Never transmits raw phone numbers.
 */
export async function reportLinqUserToMerryShipmas(
  hashedPersonId: string
): Promise<void> {
  const ingestKey = process.env.MS_INGEST_KEY;
  const projectId = process.env.MS_PROJECT_ID || "santa-s-ransom";
  if (!ingestKey) return;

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
