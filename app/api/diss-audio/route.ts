import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Deep dramatic voice ("Adam") by default; override via ELEVENLABS_VOICE_ID
const DEFAULT_VOICE_ID = "pNInz6obpgDQGcFmaJgB";

export async function POST(req: NextRequest) {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  let text = "";
  try {
    const body = (await req.json()) as { text?: string };
    text = typeof body.text === "string" ? body.text.trim().slice(0, 1200) : "";
  } catch {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  if (!text) {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5",
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.78,
            style: 0.35,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(9000),
      }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error(
        `[santas-ransom:elevenlabs] HTTP ${res.status} (voice=${voiceId}): ${errBody.slice(0, 260)}`
      );
      return NextResponse.json({ fallback: true }, { status: 200 });
    }

    const audioBytes = await res.arrayBuffer();
    if (audioBytes.byteLength === 0) {
      console.error(
        `[santas-ransom:elevenlabs] Empty audio payload returned (voice=${voiceId})`
      );
      return NextResponse.json({ fallback: true }, { status: 200 });
    }

    return new NextResponse(audioBytes, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[santas-ransom:elevenlabs] Request failed: ${msg}`);
    return NextResponse.json({ fallback: true }, { status: 200 });
  }
}
