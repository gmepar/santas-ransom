import { NextRequest, NextResponse } from "next/server";
import { runBrain } from "@/lib/brain";
import type { BrainRequest } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<BrainRequest>;
    const message = typeof body.message === "string" ? body.message : "";
    const result = await runBrain({
      message,
      sender: typeof body.sender === "string" ? body.sender : undefined,
      channel: body.channel === "linq" ? "linq" : "web",
      ransomId: typeof body.ransomId === "string" ? body.ransomId : undefined,
      proofCaption:
        typeof body.proofCaption === "string" ? body.proofCaption : undefined,
      proofImageDataUrl:
        typeof body.proofImageDataUrl === "string"
          ? body.proofImageDataUrl
          : undefined,
    });
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
