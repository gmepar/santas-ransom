import { NextResponse } from "next/server";
import { incrementVisits } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  const counts = incrementVisits();
  return NextResponse.json({ ok: true, counts }, { status: 200 });
}
