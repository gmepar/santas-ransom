import { reportLinqUserToMerryShipmas } from "./linq";
import { hashSenderId, toPublicRansom } from "./redact";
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
  friendName: "Alex",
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

function parsePactFallback(text: string) {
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
        : DEMO_PRESET.friendName);

    return {
      goal: goalPart || DEMO_PRESET.goal,
      deadlineMinutes,
      heatLevel,
      confession: confPart || DEMO_PRESET.confession,
      friendName: friendRaw.replace(/\+?\d[\d\s().-]{5,}\d/g, "").trim() || DEMO_PRESET.friendName,
    };
  }

  const deadlineMinutes = parseDeadlineMinutes(trimmed);
  const heatLevel = parseHeatLevel(trimmed);
  const goalClean = trimmed
    .replace(/^(lock|pact|goal|deal)\s*[:=-]?\s*/i, "")
    .slice(0, 120)
    .trim();

  return {
    goal: goalClean || DEMO_PRESET.goal,
    deadlineMinutes,
    heatLevel,
    confession: DEMO_PRESET.confession,
    friendName: DEMO_PRESET.friendName,
  };
}

export async function runBrain(req: BrainRequest): Promise<BrainResponse> {
  const channel: MessageChannel = req.channel === "linq" ? "linq" : "web";
  const rawSender = req.sender?.trim() || "web-tester";
  const senderHash = hashSenderId(rawSender);
  registerSender(senderHash);

  if (channel === "linq") {
    void reportLinqUserToMerryShipmas(rawSender);
  }

  const msg = (req.message || "").trim();
  const upper = msg.toUpperCase();

  // 1. START / onboarding
  if (!msg && !req.proofImageDataUrl && !req.mediaUrl) {
    const reply =
      'North Pole Ransom Desk. Tell me your goal, your deadline, and the secret you are risking if you flake (for example: "30 push-ups in 15m, if I fail tell Alex I still debug with console.log"). Or reply DEMO.';
    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: "START",
      outboundRaw: reply,
      action: "START",
    });
    return { ok: true, action: "START", reply, counts: getCounts(), turn };
  }

  if (/^(START|HI|HELLO|HELP|MENU)$/i.test(upper)) {
    const reply =
      'North Pole Ransom Desk. Tell me your goal, your deadline, and the secret you are risking if you flake (for example: "30 push-ups in 15m, if I fail tell Alex I still debug with console.log"). Or reply DEMO.';
    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      action: "START",
    });
    return { ok: true, action: "START", reply, counts: getCounts(), turn };
  }

  // 2. JOIN SR-XXXX (Real Friend Witness Mode — prevents Linq Error 2008!)
  const joinMatch = msg.match(/^JOIN\s+(SR-\d+)/i);
  if (joinMatch) {
    const targetId = joinMatch[1].toUpperCase();
    const attached = attachWitnessToRansom({
      ransomId: targetId,
      witnessChatId: req.chatId,
    });
    if (!attached) {
      const reply = `No active case found for ${targetId}. Double-check the witness code and try again.`;
      const turn = appendTurn({
        channel,
        senderHash,
        inboundRaw: msg,
        outboundRaw: reply,
        action: "JOIN",
      });
      return { ok: true, action: "JOIN", reply, counts: getCounts(), turn };
    }

    const dossierUrl = `/ransom/${attached.id}`;
    const reply = `You are locked in as verified witness for Case ${attached.id} ("${attached.goal}"). If they miss the clock, Santa texts you their unsealed confession and Rudolph's diss track right here. Dossier: ${dossierUrl}`;
    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      ransomId: attached.id,
      action: "JOIN",
      sensitiveNames: [attached.friendName],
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
      counts: getCounts(),
      turn,
    };
  }

  // 3. PROOF / photo verification flow
  if (
    /^PROOF\b/i.test(msg) ||
    Boolean(req.proofImageDataUrl) ||
    Boolean(req.mediaUrl) ||
    /^(DONE|FINISHED|CLEARED|SENT PROOF)\b/i.test(msg)
  ) {
    const target = req.ransomId
      ? getRansomById(req.ransomId)
      : getLatestLockedForSender(senderHash);

    if (!target) {
      const reply =
        "No sealed case on your line. Reply START or DEMO to lock a promise first.";
      const turn = appendTurn({
        channel,
        senderHash,
        inboundRaw: msg || "[PHOTO]",
        outboundRaw: reply,
        action: "STATUS",
      });
      return { ok: true, action: "STATUS", reply, counts: getCounts(), turn };
    }

    const caption =
      req.proofCaption?.trim() ||
      msg.replace(/^PROOF\s*[:=-]?\s*/i, "").trim() ||
      (req.mediaFilename
        ? `Sent photo ${req.mediaFilename}`
        : "Photo proof submitted.");

    const updated = await resolveProofOnRansom(target.id, {
      proofCaption: caption,
      proofImageDataUrl: req.proofImageDataUrl,
    });
    const publicCase = updated ? toPublicRansom(updated) : undefined;
    const dossierUrl = `/ransom/${target.id}`;
    const verdictTag =
      updated?.proofResult?.passed === false ? "REJECTED" : "CLEARED";
    const reply = updated?.proofResult
      ? `Case ${target.id} ${verdictTag}. ${updated.proofResult.santaReply} Dossier: ${dossierUrl}`
      : `Case ${target.id} CLEARED. Dossier: ${dossierUrl}`;

    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: msg || "[PHOTO PROOF]",
      outboundRaw: reply,
      ransomId: target.id,
      action: "PROOF",
      sensitiveNames: [target.friendName],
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
      counts: getCounts(),
      turn,
    };
  }

  // 4. FAIL / leak + diss track flow
  if (/^(FAIL|FAIL NOW|QUIT|GIVE UP|LEAK|SURRENDER|FLAKE)\b/i.test(msg)) {
    const target = req.ransomId
      ? getRansomById(req.ransomId)
      : getLatestLockedForSender(senderHash);

    if (!target) {
      const reply =
        "No active ransom to expose. Reply DEMO to seal a test pact, then try PROOF or FAIL.";
      const turn = appendTurn({
        channel,
        senderHash,
        inboundRaw: msg,
        outboundRaw: reply,
        action: "STATUS",
      });
      return { ok: true, action: "STATUS", reply, counts: getCounts(), turn };
    }

    const updated = await failRansom(target.id);
    const publicCase = updated ? toPublicRansom(updated) : undefined;
    const dossierUrl = `/ransom/${target.id}`;
    const openingBar = updated?.dissTrack?.bars[0] || "";
    const deliveryNote = updated?.witnessVerified
      ? `Dispatched directly to verified witness ${target.friendName} on iMessage.`
      : `Exposed publicly (forward the dossier to ${target.friendName}).`;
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

    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
      outboundRaw: reply,
      ransomId: target.id,
      action: "FAIL",
      sensitiveNames: [target.friendName],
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
      counts: getCounts(),
      turn,
    };
  }

  // 5. STATUS
  if (/^STATUS\b/i.test(msg)) {
    const target = req.ransomId
      ? getRansomById(req.ransomId)
      : getLatestLockedForSender(senderHash);
    const reply = target
      ? `Case ${target.id}: ${target.status}. Goal: "${target.goal}" (${target.heatLevel}). Witness code: ${target.witnessCode}. Dossier: /ransom/${target.id}`
      : "No active case on file. Reply START or DEMO to seal one.";
    const turn = appendTurn({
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
      counts: getCounts(),
      turn,
    };
  }

  // 6. CREATE / seal new social ransom
  const parsed = parsePactFallback(msg);
  const created = createRansom({
    ...parsed,
    ownerPhone: rawSender,
    ownerChatId: req.chatId,
    channel,
  });
  const dossierUrl = `/ransom/${created.ransom.id}`;
  const reply = `Case ${created.ransom.id} SEALED (${created.ransom.heatLevel}). Goal: "${created.ransom.goal}" (${created.ransom.deadlineMinutes}m). Have ${created.ransom.friendName} text "${created.ransom.witnessCode}" to join as live witness, or text a photo to prove it. Dossier: ${dossierUrl}`;

  const turn = appendTurn({
    channel,
    senderHash,
    inboundRaw: msg,
    outboundRaw: reply,
    ransomId: created.ransom.id,
    action: "CREATE",
    sensitiveNames: [created.ransom.friendName],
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
