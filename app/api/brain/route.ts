import { NextRequest, NextResponse } from "next/server";
import { runBrain } from "@/lib/brain";
import { sendLinqChatMessage } from "@/lib/linq";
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
      chatId: typeof body.chatId === "string" ? body.chatId : undefined,
      ransomId: typeof body.ransomId === "string" ? body.ransomId : undefined,
      proofCaption:
        typeof body.proofCaption === "string" ? body.proofCaption : undefined,
      proofImageDataUrl:
        typeof body.proofImageDataUrl === "string" &&
        body.proofImageDataUrl.startsWith("data:image/")
          ? body.proofImageDataUrl.slice(0, 3_000_000)
          : undefined,
      mediaUrl: typeof body.mediaUrl === "string" ? body.mediaUrl : undefined,
      mediaMimeType:
        typeof body.mediaMimeType === "string" ? body.mediaMimeType : undefined,
      mediaFilename:
        typeof body.mediaFilename === "string" ? body.mediaFilename : undefined,
    });

    if (result.witnessAlert?.chatId && result.witnessAlert.text) {
      void sendLinqChatMessage(
        result.witnessAlert.chatId,
        result.witnessAlert.text
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
