import { NextRequest, NextResponse } from "next/server";
import { runBrain } from "@/lib/brain";
import { sendLinqChatMessage, verifyLinqWebhookSignature } from "@/lib/linq";
import { claimWebhookEvent } from "@/lib/store";

export const dynamic = "force-dynamic";

const PUBLIC_BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://santas-ransom.vercel.app"
).replace(/\/$/, "");

interface LinqPart {
  type?: string;
  value?: string;
  url?: string;
  mime_type?: string;
  filename?: string;
}

interface LinqV3WebhookEnvelope {
  api_version?: string;
  webhook_version?: string;
  event_type?: string;
  event_id?: string;
  data?: {
    id?: string;
    direction?: string;
    chat?: {
      id?: string;
      is_group?: boolean;
    };
    sender_handle?: {
      handle?: string;
      is_me?: boolean;
      service?: string;
    };
    parts?: LinqPart[];
  };
}

function expandDossierLinks(text: string): string {
  return text.replace(
    /(^|\s)(\/ransom\/SR-\d+)/g,
    `$1${PUBLIC_BASE_URL}$2`
  );
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  const check = verifyLinqWebhookSignature({
    webhookId: req.headers.get("webhook-id"),
    webhookTimestamp: req.headers.get("webhook-timestamp"),
    webhookSignature: req.headers.get("webhook-signature"),
    rawBody,
  });

  if (!check.valid) {
    return NextResponse.json(
      { ok: false, error: check.reason || "invalid-signature" },
      { status: 401 }
    );
  }

  let payload: LinqV3WebhookEnvelope;
  try {
    payload = JSON.parse(rawBody) as LinqV3WebhookEnvelope;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook JSON." },
      { status: 400 }
    );
  }

  // Strictly ignore non-inbound events so Santa never loops on message.sent/delivered/read
  if (payload.event_type && payload.event_type !== "message.received") {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "event_type" },
      { status: 200 }
    );
  }

  const data = payload.data;
  if (!data) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "missing_data" },
      { status: 200 }
    );
  }

  if (data.sender_handle?.is_me === true || data.direction === "outbound") {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "self_message" },
      { status: 200 }
    );
  }

  // Atomically deduplicate retries across Lambdas using Redis SET NX EX 3600
  const eventId = payload.event_id?.trim();
  if (eventId) {
    const claimed = await claimWebhookEvent(eventId);
    if (!claimed) {
      return NextResponse.json(
        { ok: true, duplicate: true, event_id: eventId },
        { status: 200 }
      );
    }
  }

  const chatId = data.chat?.id?.trim();
  const senderHandle = data.sender_handle?.handle?.trim() || "linq-sender";
  const parts = Array.isArray(data.parts) ? data.parts : [];

  const textParts = parts
    .filter((p) => p.type === "text" && typeof p.value === "string")
    .map((p) => p.value!.trim())
    .filter(Boolean);
  const textMessage = textParts.join("\n").trim();

  const mediaPart = parts.find(
    (p) => p.type === "media" && typeof p.url === "string" && p.url.trim()
  );

  if (!textMessage && !mediaPart) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "empty_parts" },
      { status: 200 }
    );
  }

  const result = await runBrain({
    message: textMessage,
    sender: senderHandle,
    channel: "linq",
    chatId,
    mediaUrl: mediaPart?.url,
    mediaMimeType: mediaPart?.mime_type,
    mediaFilename: mediaPart?.filename,
  });

  // Always reply ONLY to active chat IDs (prevents Linq Sandbox Error 2008)
  const deliveries: Array<Promise<unknown>> = [];
  if (chatId && result.reply) {
    deliveries.push(
      sendLinqChatMessage(chatId, expandDossierLinks(result.reply))
    );
  }
  if (result.witnessAlert?.chatId && result.witnessAlert.text) {
    deliveries.push(
      sendLinqChatMessage(
        result.witnessAlert.chatId,
        expandDossierLinks(result.witnessAlert.text)
      )
    );
  }

  if (deliveries.length > 0) {
    await Promise.allSettled(deliveries);
  }

  return NextResponse.json(
    {
      ok: true,
      action: result.action,
      ransomId: result.ransomId,
      status: result.status,
      replied: Boolean(chatId),
      witnessNotified: Boolean(result.witnessAlert?.chatId),
    },
    { status: 200 }
  );
}
