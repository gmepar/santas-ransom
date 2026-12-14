import { NextRequest, NextResponse } from "next/server";
import { createStakeIntent } from "@/lib/solana";
import {
  appendTurn,
  createRansom,
  getCounts,
  listPublicRansoms,
} from "@/lib/store";
import type { DeadlineMinutes } from "@/lib/types";

export const dynamic = "force-dynamic";

function normalizeDeadline(val: unknown): DeadlineMinutes {
  const num = Number(val);
  if (num === 1 || num === 15 || num === 60) return num;
  return 15;
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      ransoms: listPublicRansoms(),
      counts: getCounts(),
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const mode = body.mode === "intent" ? "intent" : "lock";
    const goal = String(body.goal || "").trim();
    const stakeSol = Math.min(
      10,
      Math.max(0.01, Number(body.stakeSol) || 0.1)
    );

    if (!goal) {
      return NextResponse.json(
        { ok: false, error: "Goal is required." },
        { status: 400 }
      );
    }

    if (mode === "intent") {
      const intent = createStakeIntent({ goal, stakeSol });
      return NextResponse.json({ ok: true, intent }, { status: 200 });
    }

    const confession = String(body.confession || "").trim();
    const ownerPhone = String(body.ownerPhone || "+1 555-0188").trim();
    const friendName = String(body.friendName || "Alex").trim();
    const friendPhone = String(body.friendPhone || "+1 555-0199").trim();
    const deadlineMinutes = normalizeDeadline(body.deadlineMinutes);
    const confessionImageDataUrl =
      typeof body.confessionImageDataUrl === "string" &&
      body.confessionImageDataUrl.startsWith("data:image/")
        ? body.confessionImageDataUrl.slice(0, 1_500_000)
        : undefined;

    if (!confession) {
      return NextResponse.json(
        { ok: false, error: "Confession is required." },
        { status: 400 }
      );
    }

    const created = createRansom({
      goal,
      deadlineMinutes,
      stakeSol,
      confession,
      confessionImageDataUrl,
      ownerPhone,
      friendName,
      friendPhone,
      intentId: typeof body.intentId === "string" ? body.intentId : undefined,
      channel: "web",
    });

    appendTurn({
      channel: "web",
      senderHash: created.ransom.ownerHash,
      inboundRaw: `LOCK ${goal} | ${deadlineMinutes}m | ${stakeSol} SOL | Confession: ${confession} | Friend: ${friendName} ${friendPhone}`,
      outboundRaw: `Case ${created.ransom.id} LOCKED. ${stakeSol} SOL escrowed on "${goal}". Dossier: /ransom/${created.ransom.id}`,
      ransomId: created.ransom.id,
      action: "CREATE",
      sensitiveNames: [friendName],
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
      { ok: false, error: "Could not process ransom request." },
      { status: 400 }
    );
  }
}
