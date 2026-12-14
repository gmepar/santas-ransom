import { NextRequest, NextResponse } from "next/server";
import { toPublicRansom } from "@/lib/redact";
import {
  appendTurn,
  getCounts,
  getRansomById,
  passRansom,
  rehydrateRansomIfMissing,
} from "@/lib/store";
import type { PublicRansomCase } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let caption = "";
  let proofImageDataUrl: string | undefined;
  let fallbackCase:
    | (PublicRansomCase & { rawConfession?: string })
    | undefined;

  try {
    const body = (await req.json()) as {
      proofCaption?: string;
      proofImageDataUrl?: string;
      fallbackCase?: PublicRansomCase & { rawConfession?: string };
    };
    caption = typeof body.proofCaption === "string" ? body.proofCaption : "";
    if (
      typeof body.proofImageDataUrl === "string" &&
      body.proofImageDataUrl.startsWith("data:image/")
    ) {
      proofImageDataUrl = body.proofImageDataUrl.slice(0, 1_500_000);
    }
    if (body.fallbackCase?.id) {
      fallbackCase = body.fallbackCase;
    }
  } catch {
    // Allow empty JSON body for 1-click sample proof
  }

  if (!getRansomById(id) && fallbackCase) {
    rehydrateRansomIfMissing({
      id,
      goal: fallbackCase.goal,
      deadlineMinutes: fallbackCase.deadlineMinutes,
      createdAt: fallbackCase.createdAt,
      expiresAt: fallbackCase.expiresAt,
      stakeSol: fallbackCase.stakeSol,
      confession: fallbackCase.rawConfession || fallbackCase.confession,
      friendName: fallbackCase.friendName,
      friendPhoneMasked: fallbackCase.friendPhoneMasked,
      ownerPhoneMasked: fallbackCase.ownerPhoneMasked,
      solana: fallbackCase.solana,
      thread: fallbackCase.thread,
    });
  }

  const updated = await passRansom(id, {
    proofCaption: caption,
    proofImageDataUrl,
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Case not found (or cleared on cold start)." },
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
