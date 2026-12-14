import { NextRequest, NextResponse } from "next/server";
import { toPublicRansom } from "@/lib/redact";
import { appendTurn, failRansom, getCounts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const updated = await failRansom(id);

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Case not found." },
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
