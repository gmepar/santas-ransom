import { NextRequest, NextResponse } from "next/server";
import { getCounts, getPublicRansomById } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const [ransom, counts] = await Promise.all([
    getPublicRansomById(id),
    getCounts(),
  ]);
  if (!ransom) {
    return NextResponse.json(
      { ok: false, error: "Case not found." },
      { status: 404 }
    );
  }
  return NextResponse.json(
    { ok: true, ransom, counts },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
