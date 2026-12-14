import { NextRequest, NextResponse } from "next/server";
import { toPublicRansom } from "@/lib/redact";
import { appendTurn, getCounts, passRansom } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let caption = "";
  let proofImageDataUrl: string | undefined;

  try {
    const body = (await req.json()) as {
      proofCaption?: string;
      proofImageDataUrl?: string;
    };
    caption = typeof body.proofCaption === "string" ? body.proofCaption : "";
    if (
      typeof body.proofImageDataUrl === "string" &&
      body.proofImageDataUrl.startsWith("data:image/")
    ) {
      proofImageDataUrl = body.proofImageDataUrl.slice(0, 1_500_000);
    }
  } catch {
    // Allow empty JSON body for 1-click sample proof
  }

  const updated = await passRansom(id, {
    proofCaption: caption,
    proofImageDataUrl,
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Case not found." },
      { status: 404 }
    );
  }

  appendTurn({
    channel: "web",
    senderHash: updated.ownerHash,
    inboundRaw: `PROOF ${caption || "Photo proof attached"}`,
    outboundRaw: `Case ${updated.id} CLEARED. ${updated.stakeSol} SOL refunded. Dossier: /ransom/${updated.id}`,
    ransomId: updated.id,
    action: "PROOF",
    sensitiveNames: [updated.friendName],
    sensitiveSnippets: [updated.confession],
  });

  return NextResponse.json(
    {
      ok: true,
      ransom: toPublicRansom(updated),
      counts: getCounts(),
    },
    { status: 200 }
  );
}
