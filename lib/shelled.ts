import type { DissTrack, NaughtyReceipt, ProofCheckResult } from "./types";

interface ShelledCompletionConfig {
  url: string;
  apiKey: string;
  model: string;
}

function getShelledConfig(): ShelledCompletionConfig | null {
  const url = process.env.SHELLED_API_URL?.trim();
  const apiKey = process.env.SHELLED_API_KEY?.trim();
  if (!url || !apiKey) return null;
  return {
    url,
    apiKey,
    model: process.env.SHELLED_MODEL?.trim() || "gpt-4o-mini",
  };
}

async function callShelledLlm(
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const cfg = getShelledConfig();
  if (!cfg) return null;

  try {
    const endpoint = cfg.url.endsWith("/chat/completions")
      ? cfg.url
      : `${cfg.url.replace(/\/$/, "")}/chat/completions`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.7,
        max_tokens: 260,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

async function tryOptionalAudioMcp(
  lyrics: string
): Promise<string | undefined> {
  const audioUrl =
    process.env.SHELLED_MUSIC_MCP_URL?.trim() ||
    process.env.SHELLED_VOICE_MCP_URL?.trim();
  if (!audioUrl) return undefined;

  try {
    const res = await fetch(audioUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: lyrics, style: "deadpan holiday boom-bap" }),
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { audio_url?: string; url?: string };
    return data.audio_url || data.url;
  } catch {
    return undefined;
  }
}

export async function evaluateProofWithShelled(params: {
  goal: string;
  stakeSol: number;
  proofCaption?: string;
  hasImage: boolean;
}): Promise<ProofCheckResult> {
  const now = new Date().toISOString();
  const caption = params.proofCaption?.trim() || "Photo attachment submitted";

  const llmReply = await callShelledLlm(
    "You are Santa running an escrow ransom desk. Reply in 2 short, dry, deadpan sentences accepting proof reluctantly. No emojis. No exclamation marks. No hype.",
    `Goal: "${params.goal}". Stake: ${params.stakeSol} SOL. Proof submitted: "${caption}". Photo attached: ${params.hasImage ? "yes" : "no"}.`
  );

  if (llmReply) {
    return {
      verdict: "CLEARED",
      santaReply: llmReply,
      confidence: 0.94,
      engine: "shelled-ai",
      checkedAt: now,
    };
  }

  const note = params.hasImage
    ? `Photo logged for "${params.goal}". Reluctantly cleared. ${params.stakeSol} SOL released back to your wallet. Do not mistake survival for discipline.`
    : `Evidence noted for "${params.goal}". Case cleared by a thin margin. ${params.stakeSol} SOL refunded. Next time attach an actual photo.`;

  return {
    verdict: "CLEARED",
    santaReply: note,
    confidence: params.hasImage ? 0.93 : 0.84,
    engine: "local-fallback",
    checkedAt: now,
  };
}

function buildFallbackBars(params: {
  goal: string;
  stakeSol: number;
  confession: string;
  friendName: string;
}): string[] {
  const goalShort = params.goal.trim().replace(/\.$/, "");
  const confShort = params.confession.trim().replace(/\.$/, "");
  const friend = params.friendName.trim() || "your friend";

  return [
    `Clock hit zero on "${goalShort}", not a single receipt in the thread,`,
    `Staked ${params.stakeSol} SOL with your chest out, then folded right back into bed.`,
    `North Pole ledger never blinks, escrow just cleared to ${friend},`,
    `You talked like a founder all week, paid rent on an excuse in the end.`,
    `Unsealed the envelope clean, read the line right out of your file:`,
    `"${confShort}", yeah, we texted that straight down the dial.`,
    `No chimney, no mercy, just bells and a public stamp in red ink,`,
    `Keep your next promise on time, or fund ${friend}'s next dinner and drink.`,
  ];
}

export async function generateDissTrackWithShelled(params: {
  goal: string;
  stakeSol: number;
  confession: string;
  friendName: string;
}): Promise<DissTrack> {
  const llmText = await callShelledLlm(
    "You are a deadpan North Pole MC writing an 8-line rap diss track roasting someone who missed a staked deadline. Output strictly 8 lines, one bar per line, no numbering, no emojis, sharp human humor referencing the exact goal, SOL stake, friend name, and confession.",
    `Missed goal: "${params.goal}". Lost stake: ${params.stakeSol} SOL sent to ${params.friendName}. Unsealed confession: "${params.confession}".`
  );

  const parsedBars = llmText
    ? llmText
        .split(/\r?\n/)
        .map((line) => line.replace(/^\d+[.)]\s*/, "").trim())
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const useLlm = parsedBars.length >= 6;
  const bars = useLlm ? parsedBars : buildFallbackBars(params);
  const audioUrl = await tryOptionalAudioMcp(bars.join("\n"));

  const slugTitle = params.goal
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(" ")
    .toUpperCase();

  return {
    title: `COAL FOR "${slugTitle || "THE DEADLINE"}"`,
    bpm: 92,
    bars,
    summaryLine: `${params.stakeSol} SOL slashed to ${params.friendName}. Confession unsealed.`,
    engine: useLlm ? "shelled-ai" : "local-fallback",
    audioUrl,
  };
}

export function buildNaughtyReceipt(params: {
  ransomId: string;
  verdict: "NICE" | "NAUGHTY";
  goal: string;
  stakeSol: number;
  friendName: string;
  santaNote: string;
  engine: "shelled-ai" | "local-fallback";
}): NaughtyReceipt {
  const num = params.ransomId.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  return {
    receiptNo: `NP-${num}-${params.verdict === "NICE" ? "CLR" : "SLH"}`,
    issuedAt: new Date().toISOString(),
    verdict: params.verdict,
    goal: params.goal,
    stakeSol: params.stakeSol,
    settlementLine:
      params.verdict === "NICE"
        ? `REFUNDED ${params.stakeSol} SOL TO STAKER`
        : `SLASHED ${params.stakeSol} SOL TO ${params.friendName.toUpperCase()}`,
    santaNote: params.santaNote,
    engine: params.engine,
  };
}
