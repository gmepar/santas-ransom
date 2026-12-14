import { NextRequest, NextResponse } from "next/server";
import { toPublicRansom } from "@/lib/redact";
import {
  appendTurn,
  failRansom,
  getCounts,
  getRansomById,
  rehydrateRansomIfMissing,
} from "@/lib/store";
import type { PublicRansomCase } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let fallbackCase:
    | (PublicRansomCase & { rawConfession?: string })
    | undefined;

  try {
    const body = (await req.json()) as {
      fallbackCase?: PublicRansomCase & { rawConfession?: string };
    };
    if (body.fallbackCase?.id) {
      fallbackCase = body.fallbackCase;
    }
  } catch {
    // Allow empty POST body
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

  const updated = await failRansom(id);

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Case not found (or cleared on cold start)." },
      { status: 404 }
    );
  }

  appendTurn({
    channel: "web",
    senderHash: updated.ownerHash,
    inboundRaw: `FAIL ${updated.id}`,
    outboundRaw: `Case ${updated.id} LEAKED. ${updated.stakeSol} SOL slashed to ${updated.friendName}. Confession leaked: "${updated.confession}" Dossier: /ransom/${updated.id}`,
    ransomId: updated.id,
    action: "FAIL",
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
