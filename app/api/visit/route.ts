import { NextResponse } from "next/server";
import { incrementVisits } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  const counts = await incrementVisits();
  return NextResponse.json({ ok: true, counts }, { status: 200 });
}
