import {
  generateDissTrackWithGemini,
  parseNaturalPactWithGemini,
  verifyPhotoProofWithGemini,
} from "./gemini";
import { reportLinqUserToMerryShipmas } from "./linq";
import {
  hashSenderId,
  isNamedFriend,
  normalizeFriendName,
  toPublicRansom,
} from "./redact";
import {
  appendTurn,
  attachWitnessToRansom,
  createRansom,
  failRansom,
  getCounts,
  getLatestLockedForSender,
  getRansomById,
  registerSender,
  resolveProofOnRansom,
} from "./store";
import type {
  BrainRequest,
  BrainResponse,
  DeadlineMinutes,
  HeatLevel,
  MessageChannel,
} from "./types";

const DEMO_PRESET = {
  goal: "20 push-ups before midnight",
  deadlineMinutes: 15 as DeadlineMinutes,
  heatLevel: "SPICY" as HeatLevel,
  confession: "I still debug with console.log and tell everyone I'm senior",
  friendName: "Alex" as string | null,
};

function parseDeadlineMinutes(raw: string): DeadlineMinutes {
  const lower = raw.toLowerCase();
  if (/\b(1h|60m|1\s*hour|60\s*min)\b/.test(lower)) return 60;
  if (/\b(1m|1\s*min|60s)\b/.test(lower)) return 1;
  return 15;
}

function parseHeatLevel(raw: string): HeatLevel {
  const lower = raw.toLowerCase();
  if (/\b(nuclear|extreme|max|ruin)\b/.test(lower)) return "NUCLEAR";
  if (/\b(mild|soft|easy)\b/.test(lower)) return "MILD";
  return "SPICY";
}

function parsePactFallback(text: string): {
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  heatLevel: HeatLevel;
  confession: string;
  friendName: string | null;
} {
  const trimmed = text.trim();
  if (/^(demo|fill demo|sample)$/i.test(trimmed)) {
    return { ...DEMO_PRESET };
  }

  const parts = trimmed
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const goalPart = parts[0].replace(/^goal\s*[:=-]\s*/i, "").trim();
    const joined = parts.join(" | ");
    const deadlineMinutes = parseDeadlineMinutes(joined);
    const heatLevel = parseHeatLevel(joined);

    const confPart =
      parts
        .find((p) => /^(confession|secret)\s*[:=-]/i.test(p))
        ?.replace(/^(confession|secret)\s*[:=-]\s*/i, "")
        .trim() ||
      (parts.length >= 3
        ? parts[2].replace(/^(confession|secret)\s*[:=-]\s*/i, "").trim()
        : DEMO_PRESET.confession);

    const friendRaw =
      parts
        .find((p) => /^(friend|witness)\s*[:=-]/i.test(p))
        ?.replace(/^(friend|witness)\s*[:=-]\s*/i, "")
        .trim() ||
      (parts.length >= 4
        ? parts[3].replace(/^(friend|witness)\s*[:=-]\s*/i, "").trim()
        : "");

    const cleanedFriend = friendRaw
      .replace(/\+?\d[\d\s().-]{5,}\d/g, "")
      .trim();

    return {
      goal: goalPart || DEMO_PRESET.goal,
      deadlineMinutes,
      heatLevel,
      confession: confPart || DEMO_PRESET.confession,
      friendName: isNamedFriend(cleanedFriend)
        ? cleanedFriend.slice(0, 40)
        : null,
    };
  }

  const deadlineMinutes = parseDeadlineMinutes(trimmed);
  const heatLevel = parseHeatLevel(trimmed);

  // Split natural-language "goal ... if I fail / otherwise ... confession" when Gemini is unavailable
  const naturalSplit = trimmed.match(
    /^(.+?)[,.;:\s]+\b(?:if\s+i\s+(?:fail|flake|miss|don'?t)|id\s+i\s+fail|otherwise|or\s+else)\b[,:\s]+(.+)$/i
  );
  if (naturalSplit) {
    const rawGoal = naturalSplit[1]
      .replace(/^(?:i\s+will|i'll|im\s+going\s+to|i'm\s+going\s+to|lock|pact|goal|deal)\s*[:=-]?\s*/i, "")
      .slice(0, 120)
      .trim();
    const rawTail = naturalSplit[2].trim();
    const tellMatch = rawTail.match(
      /^(?:tell|text|expose(?:\s+to)?|leak(?:\s+to)?)\s+([A-Za-z][A-Za-z0-9_-]{1,24})\s+(?:that\s+)?(.+)$/i
    );
    const maybeFriend = tellMatch?.[1] || null;
    const extractedConfession = (tellMatch?.[2] || rawTail)
      .replace(/^(?:that\s+)/i, "")
      .slice(0, 280)
      .trim();

    return {
      goal: rawGoal || DEMO_PRESET.goal,
      deadlineMinutes,
      heatLevel,
      confession: extractedConfession || DEMO_PRESET.confession,
      friendName:
        maybeFriend && isNamedFriend(maybeFriend) ? maybeFriend : null,
    };
  }

  const goalClean = trimmed
    .replace(/^(lock|pact|goal|deal)\s*[:=-]?\s*/i, "")
    .slice(0, 120)
    .trim();

  return {
    goal: goalClean || DEMO_PRESET.goal,
    deadlineMinutes,
    heatLevel,
    confession: DEMO_PRESET.confession,
    friendName: null,
  };
}

export async function runBrain(req: BrainRequest): Promise<BrainResponse> {
  const channel: MessageChannel = req.channel === "linq" ? "linq" : "web";
  const rawSender = req.sender?.trim() || "web-tester";
  const senderHash = hashSenderId(rawSender);
  const initialCounts = await registerSender(senderHash);

  if (channel === "linq") {
    void reportLinqUserToMerryShipmas(rawSender);
  }

  const msg = (req.message || "").trim();
  const upper = msg.toUpperCase();
  const hasPhoto = Boolean(req.proofImageDataUrl || req.mediaUrl);

  // 1. START / onboarding
  if ((!msg && !hasPhoto) || /^(START|HI|HELLO|HELP|MENU)$/i.test(upper)) {
    const reply =
      'North Pole Ransom Desk. Tell me your promise, deadline, and the secret you are risking if you flake (for example: "30 push-ups in 15m, if I fail tell Maya I still debug with console.log"). Or reply DEMO.';
    const turn = await appendTurn({
      channel,
      senderHash,
      inboundRaw: msg || "START",
      outboundRaw: reply,
      action: "START",
    });
    return { ok: true, action: "START", reply, counts: initialCounts, turn };
  }

  // 2. JOIN SR-XXXX (Real Friend Witness Mode - prevents Linq Error 2008!)
  const joinMatch = msg.match(/^JOIN\s+(SR-\d+)/i);
  if (joinMatch) {
    const targetId = joinMatch[1].toUpperCase();
    const attached = await attachWitnessToRansom({
      ransomId: targetId,
      witnessChatId: req.chatId,
    });
    if (!attached) {
      const reply = `No active case found for ${targetId}. Double-check the witness code and try again.`;
      const turn = await appendTurn({
        channel,
        senderHash,
        inboundRaw: msg,
        outboundRaw: reply,
        action: "JOIN",
      });
      return { ok: true, action: "JOIN", reply, counts: initialCounts, turn };
    }

    const dossierUrl = `/ransom/${attached.id}`;
    const reply = `You are verified as live witness for Case ${attached.id} ("${attached.goal}"). If they miss the clock, Santa sends you their unsealed confession and Rudolph's diss track right here. Dossier: ${dossierUrl}`;
    const turn = await appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      ransomId: attached.id,
      action: "JOIN",
      sensitiveNames: isNamedFriend(attached.friendName)
        ? [attached.friendName]
        : [],
      sensitiveSnippets: [attached.confession],
    });
    return {
      ok: true,
      action: "JOIN",
      reply,
      ransomId: attached.id,
      dossierUrl,
      status: attached.status,
      ransom: toPublicRansom(attached),
      counts: await getCounts(),
      turn,
    };
  }

  // 3. PROOF / real Vision photo verification flow
  if (
    hasPhoto ||
    /^PROOF\b/i.test(msg) ||
    /^(DONE|FINISHED|CLEARED|SENT PROOF)\b/i.test(msg)
  ) {
    const target = req.ransomId
      ? await getRansomById(req.ransomId)
      : await getLatestLockedForSender(senderHash);

    if (!target) {
      const reply =
        "No sealed case on your line yet. Tell me your goal and secret, or reply DEMO first.";
      const turn = await appendTurn({
        channel,
        senderHash,
        inboundRaw: msg || "[PHOTO]",
        outboundRaw: reply,
        action: "STATUS",
      });
      return { ok: true, action: "STATUS", reply, counts: initialCounts, turn };
    }

    const caption =
      req.proofCaption?.trim() ||
      msg.replace(/^PROOF\s*[:=-]?\s*/i, "").trim() ||
      (req.mediaFilename
        ? `Sent photo ${req.mediaFilename}`
        : "Photo proof submitted.");

    const visionCheck = hasPhoto
      ? await verifyPhotoProofWithGemini({
          goal: target.goal,
          proofCaption: caption,
          proofImageDataUrl: req.proofImageDataUrl,
          mediaUrl: req.mediaUrl,
          mediaMimeType: req.mediaMimeType,
        })
      : null;

    const updated = await resolveProofOnRansom(target.id, {
      proofCaption: caption,
      proofImageDataUrl: req.proofImageDataUrl,
      precomputedCheck: visionCheck || undefined,
    });
    const publicCase = updated ? toPublicRansom(updated) : undefined;
    const dossierUrl = `/ransom/${target.id}`;
    const verdictTag =
      updated?.proofResult?.passed === false ? "REJECTED" : "CLEARED";
    const reply = updated?.proofResult
      ? `Case ${target.id} ${verdictTag}. ${updated.proofResult.santaReply} Dossier: ${dossierUrl}`
      : `Case ${target.id} CLEARED. Dossier: ${dossierUrl}`;

    const turn = await appendTurn({
      channel,
      senderHash,
      inboundRaw: msg || "[PHOTO PROOF]",
      outboundRaw: reply,
      ransomId: target.id,
      action: "PROOF",
      sensitiveNames: isNamedFriend(target.friendName)
        ? [target.friendName]
        : [],
      sensitiveSnippets: [target.confession],
    });

    return {
      ok: true,
      action: "PROOF",
      reply,
      ransomId: target.id,
      dossierUrl,
      status: updated?.status,
      ransom: publicCase,
      counts: await getCounts(),
      turn,
    };
  }

  // 4. FAIL / leak + bespoke Gemini diss track flow
  if (/^(FAIL|FAIL NOW|QUIT|GIVE UP|LEAK|SURRENDER|FLAKE)\b/i.test(msg)) {
    const target = req.ransomId
      ? await getRansomById(req.ransomId)
      : await getLatestLockedForSender(senderHash);

    if (!target) {
      const reply =
        "No active ransom to expose. Reply DEMO to seal a test pact, then try PROOF or FAIL.";
      const turn = await appendTurn({
        channel,
        senderHash,
        inboundRaw: msg,
        outboundRaw: reply,
        action: "STATUS",
      });
      return { ok: true, action: "STATUS", reply, counts: initialCounts, turn };
    }

    const geminiDiss = await generateDissTrackWithGemini({
      goal: target.goal,
      heatLevel: target.heatLevel,
      confession: target.confession,
      friendName: target.friendName,
    });

    const updated = await failRansom(target.id, geminiDiss || undefined);
    const publicCase = updated ? toPublicRansom(updated) : undefined;
    const dossierUrl = `/ransom/${target.id}`;
    const openingBar = updated?.dissTrack?.bars[0] || "";
    const namedFriend = isNamedFriend(target.friendName);
    const deliveryNote = updated?.witnessVerified
      ? namedFriend
        ? `Sent directly to verified witness ${target.friendName} on iMessage.`
        : "Sent directly to your verified witness on iMessage."
      : namedFriend
      ? `Exposed publicly (share the dossier with ${target.friendName}).`
      : "Exposed publicly (share the dossier with a friend).";
    const reply = `Case ${target.id} LEAKED. ${deliveryNote} Diss tape live: "${openingBar}" Dossier: ${dossierUrl}`;

    const witnessAlert =
      updated?.witnessVerified &&
      updated.witnessChatId &&
      updated.friendBetrayalText
        ? {
            chatId: updated.witnessChatId,
            text: `${updated.friendBetrayalText}\nDossier & Diss Track: https://santas-ransom.vercel.app${dossierUrl}`,
          }
        : undefined;

    const turn = await appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      ransomId: target.id,
      action: "FAIL",
      sensitiveNames: namedFriend ? [target.friendName] : [],
      sensitiveSnippets: [target.confession],
    });

    return {
      ok: true,
      action: "FAIL",
      reply,
      ransomId: target.id,
      dossierUrl,
      status: updated?.status,
      ransom: publicCase,
      witnessAlert,
      counts: await getCounts(),
      turn,
    };
  }

  // 5. STATUS
  if (/^STATUS\b/i.test(msg)) {
    const target = req.ransomId
      ? await getRansomById(req.ransomId)
      : await getLatestLockedForSender(senderHash);
    const reply = target
      ? `Case ${target.id}: ${target.status}. Goal: "${target.goal}" (${target.heatLevel}). Witness code: ${target.witnessCode}. Dossier: /ransom/${target.id}`
      : "No active case on file. Reply START or DEMO to seal one.";
    const turn = await appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      ransomId: target?.id,
      action: "STATUS",
    });
    return {
      ok: true,
      action: "STATUS",
      reply,
      ransomId: target?.id,
      dossierUrl: target ? `/ransom/${target.id}` : undefined,
      status: target?.status,
      ransom: target ? toPublicRansom(target) : undefined,
      counts: await getCounts(),
      turn,
    };
  }

  // 6. Natural-language Gemini parsing (skip LLM for explicit DEMO shortcut)
  const isDemoShortcut = /^(demo|fill demo|sample)$/i.test(msg);
  const geminiParsed = isDemoShortcut
    ? null
    : await parseNaturalPactWithGemini(msg);

  // If Gemini determines the message is banter/question rather than a pact
  if (geminiParsed && !geminiParsed.isPact && geminiParsed.santaReply) {
    const reply = `${geminiParsed.santaReply} Tell me your promise + secret (or reply DEMO) to seal a case.`;
    const turn = await appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      action: "STATUS",
    });
    return { ok: true, action: "STATUS", reply, counts: initialCounts, turn };
  }

  const fallback = parsePactFallback(msg);
  const goal = geminiParsed?.goal || fallback.goal;
  const deadlineMinutes =
    geminiParsed?.deadlineMinutes || fallback.deadlineMinutes;
  const heatLevel = geminiParsed?.heatLevel || fallback.heatLevel;
  const confession = geminiParsed?.confession || fallback.confession;
  const explicitFriend = geminiParsed?.friendName || fallback.friendName;
  const friendName = normalizeFriendName(explicitFriend);

  const created = await createRansom({
    goal,
    deadlineMinutes,
    heatLevel,
    confession,
    ownerPhone: rawSender,
    ownerChatId: req.chatId,
    channel,
    friendName,
  });

  const dossierUrl = `/ransom/${created.ransom.id}`;
  const santaFlair = geminiParsed?.santaReply
    ? `${geminiParsed.santaReply} `
    : "";
  const namedFriend = isNamedFriend(created.ransom.friendName);
  const witnessLine = namedFriend
    ? `Optional live witness code for ${created.ransom.friendName}: "${created.ransom.witnessCode}".`
    : `Optional witness code (send to a friend): "${created.ransom.witnessCode}".`;
  const reply = `${santaFlair}Case ${created.ransom.id} SEALED (${created.ransom.heatLevel}, ${created.ransom.deadlineMinutes}m). Send photo proof before zero, or reply FAIL. ${witnessLine} Dossier: ${dossierUrl}`;

  const turn = await appendTurn({
    channel,
    senderHash,
    inboundRaw: msg,
    outboundRaw: reply,
    ransomId: created.ransom.id,
    action: "CREATE",
    sensitiveNames: namedFriend ? [created.ransom.friendName] : [],
    sensitiveSnippets: [created.ransom.confession],
  });

  return {
    ok: true,
    action: "CREATE",
    reply,
    ransomId: created.ransom.id,
    dossierUrl,
    status: created.ransom.status,
    ransom: created.publicRansom,
    counts: created.counts,
    turn,
  };
}
