import { NextResponse } from "next/server";
import { getCounts, getStorageBackend, pingRedis } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [counts, redisStatus] = await Promise.all([getCounts(), pingRedis()]);
  return NextResponse.json(
    {
      ok: true,
      service: "santas-ransom",
      storage: getStorageBackend(),
      redisHealthy: redisStatus.healthy,
      redisPing: redisStatus.ping,
      redisLastError: redisStatus.lastError,
      timestamp: new Date().toISOString(),
      counts: {
        visits: counts.visits,
        uniqueSenders: counts.uniqueSenders,
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
