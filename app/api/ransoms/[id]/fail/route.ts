import { NextRequest, NextResponse } from "next/server";
import { generateDissTrackWithGemini } from "@/lib/gemini";
import { sendLinqChatMessage } from "@/lib/linq";
import { isNamedFriend, toPublicRansom } from "@/lib/redact";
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

  const geminiDiss = await generateDissTrackWithGemini({
    goal: existing.goal,
    heatLevel: existing.heatLevel,
    confession: existing.confession,
    friendName: existing.friendName,
  });

  const updated = await failRansom(id, geminiDiss || undefined);

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Case not found." },
      { status: 404 }
    );
  }

  // If a real Linq witness joined via JOIN SR-XXXX, send the live betrayal iMessage to their verified chat.id
  if (
    updated.witnessVerified &&
    updated.witnessChatId &&
    updated.friendBetrayalText
  ) {
    void sendLinqChatMessage(
      updated.witnessChatId,
      `${updated.friendBetrayalText}\nDossier & Diss Track: https://santas-ransom.vercel.app/ransom/${updated.id}`
    );
  }

  await appendTurn({
    channel: "web",
    senderHash: updated.ownerHash,
    inboundRaw: `FAIL ${updated.id}`,
    outboundRaw: `Case ${updated.id} LEAKED.${isNamedFriend(updated.friendName) ? ` Alerted ${updated.friendName}.` : ""} Confession leaked: "${updated.confession}" Dossier: /ransom/${updated.id}`,
    ransomId: updated.id,
    action: "FAIL",
    sensitiveNames: isNamedFriend(updated.friendName)
      ? [updated.friendName]
      : [],
    sensitiveSnippets: [updated.confession],
  });

  const counts = await getCounts();
  return NextResponse.json(
    {
      ok: true,
      ransom: toPublicRansom(updated),
      counts,
    },
    { status: 200 }
  );
}
