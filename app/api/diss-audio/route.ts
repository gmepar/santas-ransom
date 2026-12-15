import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Gritty/raspy character voice ("Callum") by default; fallback to warm noir ("George")
const CALLUM_VOICE_ID = "N2lVS1w4EtoT3dr4eOWO";
const GEORGE_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
const ELEVENLABS_MODEL_ID = "eleven_multilingual_v2";
const OUTPUT_FORMAT = "mp3_44100_128";

const EXPRESSIVE_VOICE_SETTINGS = {
  stability: 0.32,
  similarity_boost: 0.78,
  style: 0.65,
  use_speaker_boost: true,
};

function cleanSpokenBar(bar: string): string {
  const cleaned = bar
    .replace(/\s+/g, " ")
    .replace(/[“”"]/g, "")
    .replace(/\bLEAKED\b/g, "leaked")
    .replace(/\bNUCLEAR\b/g, "nuclear")
    .trim();
  if (!cleaned) return "";
  if (/[.!?]$/.test(cleaned)) return cleaned;
  return cleaned.replace(/[,;:]+$/, "") + ".";
}

function buildSpokenScript(body: { text?: unknown; bars?: unknown }): string {
  if (Array.isArray(body.bars) && body.bars.length > 0) {
    const lines = body.bars
      .map((item) => cleanSpokenBar(String(item || "")))
      .filter(Boolean);
    if (lines.length > 0) {
      return lines.join("\n").slice(0, 1400);
    }
  }

  if (typeof body.text === "string" && body.text.trim()) {
    const lines = body.text
      .split(/\s*\.\.\.\s*|\r?\n/)
      .map(cleanSpokenBar)
      .filter(Boolean);
    return (lines.length > 0 ? lines.join("\n") : body.text.trim()).slice(
      0,
      1400
    );
  }

  return "";
}

async function synthesizeWithVoice(params: {
  apiKey: string;
  voiceId: string;
  text: string;
}): Promise<
  | { ok: true; audio: ArrayBuffer }
  | { ok: false; status?: number; retryFallbackVoice: boolean }
> {
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(params.voiceId)}?output_format=${OUTPUT_FORMAT}`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "xi-api-key": params.apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: params.text,
        model_id: ELEVENLABS_MODEL_ID,
        voice_settings: EXPRESSIVE_VOICE_SETTINGS,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error(
        `[santas-ransom:elevenlabs] HTTP ${res.status} (voice=${params.voiceId}, model=${ELEVENLABS_MODEL_ID}): ${errBody.slice(0, 260)}`
      );
      const retryFallbackVoice =
        res.status === 400 || res.status === 404 || res.status === 422;
      return { ok: false, status: res.status, retryFallbackVoice };
    }

    const audio = await res.arrayBuffer();
    if (audio.byteLength === 0) {
      console.error(
        `[santas-ransom:elevenlabs] Empty audio payload returned (voice=${params.voiceId})`
      );
      return { ok: false, retryFallbackVoice: true };
    }

    return { ok: true, audio };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      `[santas-ransom:elevenlabs] Request failed (voice=${params.voiceId}): ${msg}`
    );
    return { ok: false, retryFallbackVoice: false };
  }
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  let text = "";
  try {
    const body = (await req.json()) as { text?: unknown; bars?: unknown };
    text = buildSpokenScript(body);
  } catch {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  if (!text) {
    return NextResponse.json({ fallback: true }, { status: 200 });
  }

  const customVoice = process.env.ELEVENLABS_VOICE_ID?.trim();
  const candidates: Array<{ id: string; label: string }> = [];
  if (customVoice) {
    candidates.push({ id: customVoice, label: "custom" });
  }
  if (!candidates.some((c) => c.id === CALLUM_VOICE_ID)) {
    candidates.push({ id: CALLUM_VOICE_ID, label: "callum" });
  }
  if (!candidates.some((c) => c.id === GEORGE_VOICE_ID)) {
    candidates.push({ id: GEORGE_VOICE_ID, label: "george" });
  }

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const attempt = await synthesizeWithVoice({
      apiKey,
      voiceId: candidate.id,
      text,
    });
    if (attempt.ok) {
      return new NextResponse(attempt.audio, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "no-store",
          "X-Diss-Voice": candidate.label,
          "X-Diss-Model": ELEVENLABS_MODEL_ID,
        },
      });
    }
    if (!attempt.retryFallbackVoice) {
      break;
    }
  }

  return NextResponse.json({ fallback: true }, { status: 200 });
}
