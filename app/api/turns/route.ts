import { NextResponse } from "next/server";
import { getCounts, getRecentRedactedTurns } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [turns, counts] = await Promise.all([
    getRecentRedactedTurns(5),
    getCounts(),
  ]);
  return NextResponse.json(
    {
      ok: true,
      turns,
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
