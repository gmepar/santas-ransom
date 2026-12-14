import { NextResponse } from "next/server";
import { getCounts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const counts = getCounts();
  return NextResponse.json(
    {
      ok: true,
      service: "santas-ransom",
      timestamp: new Date().toISOString(),
      counts: {
        visits: counts.visits,
        uniqueSenders: counts.uniqueSenders,
      },
    },
    { status: 200 }
  );
}
