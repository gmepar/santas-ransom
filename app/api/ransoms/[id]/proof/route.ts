import { NextRequest, NextResponse } from "next/server";
import { verifyPhotoProofWithGemini } from "@/lib/gemini";
import { isNamedFriend, toPublicRansom } from "@/lib/redact";
import {
  appendTurn,
  getCounts,
  getRansomById,
  rehydrateRansomIfMissing,
  resolveProofOnRansom,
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
      proofImageDataUrl = body.proofImageDataUrl.slice(0, 3_000_000);
    }
    if (body.fallbackCase?.id) {
      fallbackCase = body.fallbackCase;
    }
  } catch {
    // Allow empty body
  }

  let existing = await getRansomById(id);
  if (!existing && fallbackCase) {
    existing = await rehydrateRansomIfMissing({
      id,
      goal: fallbackCase.goal,
      deadlineMinutes: fallbackCase.deadlineMinutes,
      createdAt: fallbackCase.createdAt,
      expiresAt: fallbackCase.expiresAt,
      heatLevel: fallbackCase.heatLevel,
      confession: fallbackCase.rawConfession || fallbackCase.confession,
      friendName: fallbackCase.friendName,
      witnessCode: fallbackCase.witnessCode,
      witnessVerified: fallbackCase.witnessVerified,
      ownerPhoneMasked: fallbackCase.ownerPhoneMasked,
      thread: fallbackCase.thread,
    });
  }

  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Case not found (or cleared on cold start)." },
      { status: 404 }
    );
  }

  const visionCheck = proofImageDataUrl
    ? await verifyPhotoProofWithGemini({
        goal: existing.goal,
        proofCaption: caption,
        proofImageDataUrl,
      })
    : null;

  const updated = await resolveProofOnRansom(id, {
    proofCaption: caption,
    proofImageDataUrl,
    precomputedCheck: visionCheck || undefined,
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Case not found." },
      { status: 404 }
    );
  }

  const statusWord = updated.status === "CLEARED" ? "CLEARED" : "REJECTED";
  await appendTurn({
    channel: "web",
    senderHash: updated.ownerHash,
    inboundRaw: `PROOF ${caption || "Photo proof attached"}`,
    outboundRaw: `Case ${updated.id} ${statusWord}. ${updated.proofResult?.santaReply || ""} Dossier: /ransom/${updated.id}`,
    ransomId: updated.id,
    action: "PROOF",
    sensitiveNames: isNamedFriend(updated.friendName)
      ? [updated.friendName]
      : [],
    sensitiveSnippets: [updated.confession],
  });

  const counts = await getCounts();
  return NextResponse.json(
    {
      ok: true,
      passed: updated.proofResult?.passed ?? updated.status === "CLEARED",
      ransom: toPublicRansom(updated),
      counts,
    },
    { status: 200 }
  );
}
