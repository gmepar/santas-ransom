import { NextRequest, NextResponse } from "next/server";
import { runBrain } from "@/lib/brain";
import { verifyLinqWebhookSignature } from "@/lib/linq";

export const dynamic = "force-dynamic";

interface LinqPayload {
  from?: string;
  sender?: string;
  text?: string;
  body?: string;
  message?: {
    text?: string;
    from?: string;
  };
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

  let parsed: LinqPayload = {};
  try {
    parsed = JSON.parse(rawBody) as LinqPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook JSON." },
      { status: 400 }
    );
  }

  const text =
    parsed.text || parsed.body || parsed.message?.text || "START";
  const sender =
    parsed.from || parsed.sender || parsed.message?.from || "linq-sender";

  const result = await runBrain({
    message: text,
    sender,
    channel: "linq",
  });

  return NextResponse.json(result, { status: 200 });
}
