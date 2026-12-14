import { NextResponse } from "next/server";
import { getCounts, getStorageBackend } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const counts = await getCounts();
  return NextResponse.json(
    {
      ok: true,
      service: "santas-ransom",
      storage: getStorageBackend(),
      timestamp: new Date().toISOString(),
      counts: {
        visits: counts.visits,
        uniqueSenders: counts.uniqueSenders,
      },
    },
    { status: 200 }
  );
}
