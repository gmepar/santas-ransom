import { isNamedFriend } from "./redact";
import type {
  AiEngine,
  DissTrack,
  HeatLevel,
  NaughtyReceipt,
  ProofCheckResult,
} from "./types";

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

export async function evaluateProofWithShelled(params: {
  goal: string;
  heatLevel: HeatLevel;
  proofCaption?: string;
  hasImage: boolean;
}): Promise<ProofCheckResult> {
  const now = new Date().toISOString();
  const caption = params.proofCaption?.trim() || "Photo attachment submitted";

  const llmReply = await callShelledLlm(
    "You are Santa running a social accountability ransom desk. Reply in 2 short, dry, deadpan sentences accepting proof reluctantly. No emojis. No hype.",
    `Goal: "${params.goal}". Heat level: ${params.heatLevel}. Proof submitted: "${caption}". Photo attached: ${params.hasImage ? "yes" : "no"}.`
  );

  if (llmReply) {
    return {
      passed: true,
      verdict: "CLEARED",
      observed: caption,
      santaReply: llmReply,
      engine: "shelled-ai",
      checkedAt: now,
    };
  }

  const note = params.hasImage
    ? `Photo logged for "${params.goal}". Reluctantly cleared. Your confession stays locked in the vault. Do not mistake survival for discipline.`
    : `Evidence logged for "${params.goal}". Barely cleared. Confession stays sealed. Next time send an actual photo.`;

  return {
    passed: true,
    verdict: "CLEARED",
    observed: params.hasImage ? "Photo proof attached." : caption,
    santaReply: note,
    engine: "local-fallback",
    checkedAt: now,
  };
}

export function buildFallbackBars(params: {
  goal: string;
  heatLevel: HeatLevel;
  confession: string;
  friendName: string;
}): string[] {
  const goalShort = params.goal.trim().replace(/\.$/, "");
  const confShort = params.confession.trim().replace(/\.$/, "");
  const friend = isNamedFriend(params.friendName)
    ? params.friendName.trim()
    : "the group chat";

  return [
    `The clock hit zero on ${goalShort}, and not a single photo showed up.`,
    `You talked real big on a ${params.heatLevel.toLowerCase()} pact, then folded before the night warmed up.`,
    `North Pole wiretap never blinks, and Rudolph just bounced the beat for ${friend}.`,
    `Swore you had real discipline, then handed me an excuse at the bitter end.`,
    `So I cracked the wax seal open and read your own confession out loud.`,
    `${confShort}. Yeah, we just aired that straight to the crowd.`,
    `No chimney and no mercy, just sleigh bells and a red stamp in fresh ink.`,
    `Keep your next promise on time, before ${friend} forwards this link!`,
  ];
}

export async function generateDissTrackWithShelled(params: {
  goal: string;
  heatLevel: HeatLevel;
  confession: string;
  friendName: string;
}): Promise<DissTrack> {
  const llmText = await callShelledLlm(
    "You are Santa and Rudolph writing an 8-line rap diss track roasting someone who missed a social accountability deadline. Output strictly 8 lines, one bar per line, no numbering, no emojis, sharp human humor referencing the exact goal, friend name, and confession.",
    `Missed goal: "${params.goal}". Heat: ${params.heatLevel}. Witness: ${params.friendName}. Unsealed confession: "${params.confession}".`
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
    summaryLine: isNamedFriend(params.friendName)
      ? `Confession unsealed for ${params.friendName}. Diss tape live.`
      : "Confession unsealed publicly. Diss tape live.",
    engine: useLlm ? "shelled-ai" : "local-fallback",
  };
}

export function buildNaughtyReceipt(params: {
  ransomId: string;
  verdict: "NICE" | "NAUGHTY";
  goal: string;
  heatLevel: HeatLevel;
  friendName: string;
  witnessVerified: boolean;
  santaNote: string;
  engine: AiEngine;
}): NaughtyReceipt {
  const num = params.ransomId.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  const named = isNamedFriend(params.friendName);
  return {
    receiptNo: `NP-${num}-${params.verdict === "NICE" ? "CLR" : "LEAK"}`,
    issuedAt: new Date().toISOString(),
    verdict: params.verdict,
    goal: params.goal,
    heatLevel: params.heatLevel,
    outcomeLine:
      params.verdict === "NICE"
        ? "CONFESSION STAYED SEALED · NICE LIST"
        : params.witnessVerified
        ? named
          ? `EXPOSED DIRECTLY TO ${params.friendName.toUpperCase()} ON IMESSAGE`
          : "EXPOSED DIRECTLY TO LIVE WITNESS ON IMESSAGE"
        : named
        ? `EXPOSED PUBLICLY · READY TO SEND TO ${params.friendName.toUpperCase()}`
        : "EXPOSED PUBLICLY · READY TO SHARE",
    santaNote: params.santaNote,
    engine: params.engine,
  };
}
