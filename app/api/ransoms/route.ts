import { NextRequest, NextResponse } from "next/server";
import { isNamedFriend, normalizeFriendName } from "@/lib/redact";
import {
  appendTurn,
  createRansom,
  getCounts,
  listPublicRansoms,
} from "@/lib/store";
import type { DeadlineMinutes, HeatLevel } from "@/lib/types";

export const dynamic = "force-dynamic";

function normalizeDeadline(val: unknown): DeadlineMinutes {
  const num = Number(val);
  if (num === 1 || num === 15 || num === 60) return num;
  return 15;
}

function normalizeHeat(val: unknown): HeatLevel {
  const upper = String(val || "SPICY").toUpperCase();
  if (upper === "MILD" || upper === "SPICY" || upper === "NUCLEAR") {
    return upper;
  }
  return "SPICY";
}

export async function GET() {
  const [ransoms, counts] = await Promise.all([
    listPublicRansoms(),
    getCounts(),
  ]);
  return NextResponse.json(
    {
      ok: true,
      ransoms,
      counts,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const goal = String(body.goal || "").trim();
    const confession = String(body.confession || "").trim();
    const friendName = normalizeFriendName(
      typeof body.friendName === "string" ? body.friendName : undefined
    );
    const deadlineMinutes = normalizeDeadline(body.deadlineMinutes);
    const heatLevel = normalizeHeat(body.heatLevel);
    const confessionImageDataUrl =
      typeof body.confessionImageDataUrl === "string" &&
      body.confessionImageDataUrl.startsWith("data:image/")
        ? body.confessionImageDataUrl.slice(0, 1_500_000)
        : undefined;

    if (!goal) {
      return NextResponse.json(
        { ok: false, error: "Goal is required." },
        { status: 400 }
      );
    }

    if (!confession) {
      return NextResponse.json(
        { ok: false, error: "Secret confession is required." },
        { status: 400 }
      );
    }

    const created = await createRansom({
      goal,
      deadlineMinutes,
      heatLevel,
      confession,
      confessionImageDataUrl,
      ownerPhone:
        typeof body.ownerPhone === "string" && body.ownerPhone.trim()
          ? body.ownerPhone.trim()
          : "web-player",
      friendName,
      channel: "web",
    });

    await appendTurn({
      channel: "web",
      senderHash: created.ransom.ownerHash,
      inboundRaw: `SEAL ${goal} | ${deadlineMinutes}m | ${heatLevel} | Confession: ${confession}${isNamedFriend(friendName) ? ` | Witness: ${friendName}` : ""}`,
      outboundRaw: `Case ${created.ransom.id} SEALED (${heatLevel}). Goal: "${goal}". Witness code: ${created.ransom.witnessCode}. Dossier: /ransom/${created.ransom.id}`,
      ransomId: created.ransom.id,
      action: "CREATE",
      sensitiveNames: isNamedFriend(friendName) ? [friendName] : [],
      sensitiveSnippets: [confession],
    });

    return NextResponse.json(
      {
        ok: true,
        ransom: created.publicRansom,
        counts: created.counts,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not seal ransom pact." },
      { status: 400 }
    );
  }
}
