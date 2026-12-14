import { NextResponse } from "next/server";
import { getCounts, getRecentRedactedTurns } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      turns: getRecentRedactedTurns(5),
      counts: getCounts(),
    },
    { status: 200 }
  );
}
