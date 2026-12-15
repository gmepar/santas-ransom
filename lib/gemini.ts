import { isNamedFriend } from "./redact";
import type {
  AiEngine,
  DeadlineMinutes,
  DissTrack,
  HeatLevel,
  ProofCheckResult,
} from "./types";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

function getGeminiEngineTag(): AiEngine {
  const model = getGeminiModel();
  return model.startsWith("gemini-")
    ? (model as `gemini-${string}`)
    : "gemini-3.5-flash-lite";
}

function getGeminiEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

interface GeminiTextPart {
  text: string;
}

interface GeminiInlineDataPart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

type GeminiPart = GeminiTextPart | GeminiInlineDataPart;

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key || null;
}

function buildGenerationConfig(
  model: string,
  includeThinkingConfig: boolean
): Record<string, unknown> {
  const config: Record<string, unknown> = {
    temperature: 0.7,
    responseMimeType: "application/json",
  };

  if (includeThinkingConfig) {
    if (model.startsWith("gemini-2.5")) {
      config.thinkingConfig = { thinkingBudget: 0 };
    } else if (model.startsWith("gemini-3")) {
      config.thinkingConfig = { thinkingLevel: "minimal" };
    }
  }

  return config;
}

async function callGeminiJson<T>(
  parts: GeminiPart[],
  timeoutMs = 6500
): Promise<T | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;

  const model = getGeminiModel();
  const endpoint = getGeminiEndpoint(model);

  const sendAttempt = async (includeThinkingConfig: boolean) => {
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: buildGenerationConfig(model, includeThinkingConfig),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  };

  try {
    let res = await sendAttempt(true);

    // If a model variant rejects thinkingConfig with HTTP 400, retry once without it
    if (res.status === 400) {
      const errBody = await res.text().catch(() => "");
      if (/thinking/i.test(errBody)) {
        console.error(
          `[santas-ransom:gemini] ${model} rejected thinkingConfig (HTTP 400), retrying without thinkingConfig`
        );
        res = await sendAttempt(false);
      } else {
        console.error(
          `[santas-ransom:gemini] ${model} HTTP 400: ${errBody.slice(0, 260)}`
        );
        return null;
      }
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error(
        `[santas-ransom:gemini] ${model} HTTP ${res.status}: ${errBody.slice(0, 260)}`
      );
      return null;
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string; thought?: boolean }>;
        };
      }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text || "")
      .join("")
      .trim();

    if (!rawText) {
      console.error(
        `[santas-ransom:gemini] ${model} returned empty candidate text`
      );
      return null;
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    return JSON.parse(cleaned) as T;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[santas-ransom:gemini] ${model} request failed: ${msg}`);
    return null;
  }
}

export interface ParsedNaturalPact {
  isPact: boolean;
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  heatLevel: HeatLevel;
  confession: string;
  friendName: string | null;
  santaReply: string;
}

function normalizeDeadline(val: unknown): DeadlineMinutes {
  const num = Number(val);
  if (num <= 5) return 1;
  if (num >= 40) return 60;
  return 15;
}

function normalizeHeat(val: unknown): HeatLevel {
  const upper = String(val || "SPICY").toUpperCase();
  if (upper === "MILD" || upper === "SPICY" || upper === "NUCLEAR") {
    return upper;
  }
  return "SPICY";
}

export async function parseNaturalPactWithGemini(
  message: string
): Promise<ParsedNaturalPact | null> {
  const prompt = [
    "You are Santa running Santa's Ransom, a cheeky, deadpan social accountability game over iMessage.",
    "Users text you a natural-language promise/goal, optional deadline, an embarrassing confession to risk if they flake, and an optional friend name.",
    "Decide if the message is creating a ransom pact (isPact=true) or just banter/a question (isPact=false).",
    "Return strict JSON matching this exact schema:",
    "{",
    '  "isPact": boolean,',
    '  "goal": string (concise promise, e.g. "30 push-ups"),',
    '  "deadlineMinutes": 1 | 15 | 60 (pick closest bucket: <=5m -> 1, 6..39m -> 15, >=40m -> 60),',
    '  "heatLevel": "MILD" | "SPICY" | "NUCLEAR" (rate confession severity),',
    '  "confession": string (exact secret they risked, or "" if they did not provide one),',
    '  "friendName": string | null (ONLY set if the user explicitly named a specific person like "Maya" or "Sam"; otherwise return null. NEVER invent a name like "Alex" or use generic words like "everyone" or "friends"),',
    '  "santaReply": string (1-2 sharp, deadpan, witty sentences in Santa\'s voice; no emojis, no buzzwords)',
    "}",
    "",
    `User message: ${JSON.stringify(message)}`,
  ].join("\n");

  const parsed = await callGeminiJson<Partial<ParsedNaturalPact>>(
    [{ text: prompt }],
    4800
  );
  if (!parsed || typeof parsed.isPact !== "boolean") return null;

  const rawFriend =
    typeof parsed.friendName === "string" ? parsed.friendName.trim() : "";

  return {
    isPact: parsed.isPact,
    goal: typeof parsed.goal === "string" ? parsed.goal.trim().slice(0, 120) : "",
    deadlineMinutes: normalizeDeadline(parsed.deadlineMinutes),
    heatLevel: normalizeHeat(parsed.heatLevel),
    confession:
      typeof parsed.confession === "string"
        ? parsed.confession.trim().slice(0, 280)
        : "",
    friendName: isNamedFriend(rawFriend) ? rawFriend.slice(0, 40) : null,
    santaReply:
      typeof parsed.santaReply === "string" ? parsed.santaReply.trim() : "",
  };
}

function parseDataUrl(
  dataUrl: string
): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

async function fetchMediaAsBase64(
  mediaUrl: string,
  fallbackMime = "image/jpeg"
): Promise<{ mimeType: string; base64: string } | null> {
  try {
    const headers: Record<string, string> = {};
    if (
      mediaUrl.includes("linqapp.com") &&
      process.env.LINQ_API_KEY?.trim()
    ) {
      headers.Authorization = `Bearer ${process.env.LINQ_API_KEY.trim()}`;
    }

    let res = await fetch(mediaUrl, {
      headers,
      signal: AbortSignal.timeout(4000),
    });

    // Some signed CDN URLs reject Authorization headers; retry clean if 400/403
    if (!res.ok && headers.Authorization) {
      res = await fetch(mediaUrl, { signal: AbortSignal.timeout(4000) });
    }
    if (!res.ok) return null;

    const contentType =
      res.headers.get("content-type")?.split(";")[0]?.trim() || fallbackMime;
    if (!contentType.startsWith("image/")) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > 4_500_000) return null;

    return {
      mimeType: contentType,
      base64: buf.toString("base64"),
    };
  } catch {
    return null;
  }
}

export async function verifyPhotoProofWithGemini(params: {
  goal: string;
  proofCaption?: string;
  proofImageDataUrl?: string;
  mediaUrl?: string;
  mediaMimeType?: string;
}): Promise<ProofCheckResult | null> {
  if (!getGeminiApiKey()) return null;

  let imageData: { mimeType: string; base64: string } | null = null;
  if (params.proofImageDataUrl) {
    imageData = parseDataUrl(params.proofImageDataUrl);
  } else if (params.mediaUrl) {
    imageData = await fetchMediaAsBase64(
      params.mediaUrl,
      params.mediaMimeType || "image/jpeg"
    );
  }

  // Only invoke Vision when we actually have a real raster image (not SVG)
  if (
    !imageData ||
    imageData.mimeType === "image/svg+xml" ||
    !imageData.mimeType.startsWith("image/")
  ) {
    return null;
  }

  const prompt = [
    "You are Santa judging photo proof for Santa's Ransom.",
    `The user's stated goal is: "${params.goal}".`,
    params.proofCaption
      ? `User caption: "${params.proofCaption}".`
      : "No caption provided.",
    "Inspect the attached photo carefully and honestly.",
    "- Set passed=true ONLY if the photo genuinely shows reasonable evidence of doing or completing the stated goal (e.g. workout/gym/sweaty selfie/fitness app for exercise; code editor/terminal/deploy for shipping; clean room/desk for cleaning; book/notes for studying; running/outdoors/Strava for running).",
    "- Set passed=false if the photo is clearly fake, blank, a random unrelated object (like a coffee mug, ceiling, blank wall, random meme, pet, or random desk when the goal is push-ups/running/cooking).",
    "- In 'observed', state in one concrete short sentence what is actually visible in the photo.",
    "- In 'santaReply', respond in 1-2 short, dry, witty, deadpan sentences referencing what you actually saw. If passed=false, call out what is really in the photo and mock them for trying to fool Santa. No emojis.",
    'Return strict JSON: { "passed": boolean, "observed": string, "santaReply": string }',
  ].join("\n");

  const result = await callGeminiJson<{
    passed?: boolean;
    observed?: string;
    santaReply?: string;
  }>(
    [
      {
        inlineData: {
          mimeType: imageData.mimeType,
          data: imageData.base64,
        },
      },
      { text: prompt },
    ],
    7500
  );

  if (!result || typeof result.passed !== "boolean") return null;

  const observed =
    typeof result.observed === "string" && result.observed.trim()
      ? result.observed.trim()
      : "Photo inspected by Santa Vision.";
  const santaReply =
    typeof result.santaReply === "string" && result.santaReply.trim()
      ? result.santaReply.trim()
      : result.passed
      ? `Fine. Verified "${params.goal}". Confession stays locked.`
      : `Nice try. That photo does not prove "${params.goal}". Case stays locked.`;

  return {
    passed: result.passed,
    verdict: result.passed ? "CLEARED" : "REJECTED",
    observed,
    santaReply,
    engine: getGeminiEngineTag(),
    checkedAt: new Date().toISOString(),
  };
}

export async function generateDissTrackWithGemini(params: {
  goal: string;
  heatLevel: HeatLevel;
  confession: string;
  friendName: string;
}): Promise<DissTrack | null> {
  if (!getGeminiApiKey()) return null;

  const namedFriend = isNamedFriend(params.friendName);
  const prompt = [
    "You are a gravelly, witty late-night noir Santa and Rudolph the Reindeer performing a rhythmic spoken-word comedic roast over a slow 92 BPM beat for someone who flaked on their deadline.",
    `Missed goal: "${params.goal}"`,
    `Heat level: ${params.heatLevel}`,
    `Unsealed confession: "${params.confession}"`,
    namedFriend
      ? `Witness friend: "${params.friendName}"`
      : "Witness friend: none named (roast them to their friends/group chat generally; do not invent a person's name)",
    namedFriend
      ? "Write 6 to 8 short, conversational spoken-word roast bars that naturally roast the missed goal and confession, with a smooth shoutout to Rudolph on the beat and the friend witness."
      : "Write 6 to 8 short, conversational spoken-word roast bars that naturally roast the missed goal and confession, with a smooth shoutout to Rudolph on the beat and the group chat.",
    "Voice-delivery rules (critical for natural TTS cadence):",
    "- Keep each bar tight (8 to 14 words) with rhythmic flow and natural conversational contractions.",
    "- End every bar with crisp punctuation (period, exclamation mark, or question mark) instead of trailing commas so the speaker pauses cleanly between punchlines.",
    "- Do NOT wrap phrases in nested quotation marks, do NOT use ALL-CAPS shouty words like LEAKED, and do NOT use em dashes, emojis, or generic AI cliches.",
    "- Keep humor dry, clever, and safe for a hackathon demo (roast procrastination and the confession, no slurs or hate).",
    'Return strict JSON: { "title": string (short uppercase track title), "bars": string[] }',
  ].join("\n");

  const result = await callGeminiJson<{ title?: string; bars?: string[] }>(
    [{ text: prompt }],
    6500
  );

  if (!result || !Array.isArray(result.bars)) return null;

  const bars = result.bars
    .map((b) => String(b || "").trim())
    .filter(Boolean)
    .slice(0, 8);

  if (bars.length < 6) return null;

  const fallbackSlug = params.goal
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(" ")
    .toUpperCase();

  return {
    title:
      typeof result.title === "string" && result.title.trim()
        ? result.title.trim().toUpperCase().slice(0, 48)
        : `COAL FOR "${fallbackSlug || "THE DEADLINE"}"`,
    bpm: 92,
    bars,
    summaryLine: namedFriend
      ? `Confession unsealed for ${params.friendName}. Custom Gemini diss tape live.`
      : "Confession unsealed publicly. Custom Gemini diss tape live.",
    engine: getGeminiEngineTag(),
  };
}
