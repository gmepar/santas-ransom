import { reportLinqUserToMerryShipmas } from "./linq";
import { hashSenderId, toPublicRansom } from "./redact";
import {
  appendTurn,
  createRansom,
  failRansom,
  getCounts,
  getLatestLockedForSender,
  getRansomById,
  passRansom,
  registerSender,
} from "./store";
import type {
  BrainRequest,
  BrainResponse,
  DeadlineMinutes,
  MessageChannel,
} from "./types";

const DEMO_PRESET = {
  goal: "20 push-ups before midnight",
  deadlineMinutes: 15 as DeadlineMinutes,
  stakeSol: 0.1,
  confession: "I still debug with console.log and tell everyone I'm senior",
  ownerPhone: "+1 555-0188",
  friendName: "Alex",
  friendPhone: "+1 555-0199",
};

function parseDeadlineMinutes(raw: string): DeadlineMinutes {
  const lower = raw.toLowerCase();
  if (/\b(1h|60m|1\s*hour|60\s*min)\b/.test(lower)) return 60;
  if (/\b(1m|1\s*min|60s)\b/.test(lower)) return 1;
  return 15;
}

function parseStakeSol(raw: string): number {
  const match = raw.match(/(\d+(?:\.\d+)?)\s*sol\b/i);
  if (!match) return 0.1;
  const val = Number(match[1]);
  if (!Number.isFinite(val) || val <= 0) return 0.1;
  return Math.min(10, Math.max(0.01, Math.round(val * 100) / 100));
}

function parsePactFromText(text: string, senderFallback: string) {
  const trimmed = text.trim();
  if (/^(demo|fill demo|sample)$/i.test(trimmed)) {
    return {
      ...DEMO_PRESET,
      ownerPhone: senderFallback.startsWith("+")
        ? senderFallback
        : DEMO_PRESET.ownerPhone,
    };
  }

  const parts = trimmed
    .split("|")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const goalPart = parts[0].replace(/^goal\s*[:=-]\s*/i, "").trim();
    const joined = parts.join(" | ");
    const deadlineMinutes = parseDeadlineMinutes(joined);
    const stakeSol = parseStakeSol(joined);

    const confPart =
      parts
        .find((p) => /^confession\s*[:=-]/i.test(p))
        ?.replace(/^confession\s*[:=-]\s*/i, "")
        .trim() ||
      (parts.length >= 4
        ? parts[3].replace(/^confession\s*[:=-]\s*/i, "").trim()
        : DEMO_PRESET.confession);

    const friendRaw =
      parts
        .find((p) => /^friend\s*[:=-]/i.test(p))
        ?.replace(/^friend\s*[:=-]\s*/i, "")
        .trim() ||
      (parts.length >= 5
        ? parts[4].replace(/^friend\s*[:=-]\s*/i, "").trim()
        : `${DEMO_PRESET.friendName} ${DEMO_PRESET.friendPhone}`);

    const phoneMatch = friendRaw.match(/(\+?\d[\d\s().-]{6,}\d)/);
    const friendPhone = phoneMatch ? phoneMatch[1].trim() : DEMO_PRESET.friendPhone;
    const friendName =
      friendRaw
        .replace(friendPhone, "")
        .replace(/[·,-]+/g, " ")
        .trim() || DEMO_PRESET.friendName;

    return {
      goal: goalPart || DEMO_PRESET.goal,
      deadlineMinutes,
      stakeSol,
      confession: confPart || DEMO_PRESET.confession,
      ownerPhone: senderFallback.startsWith("+")
        ? senderFallback
        : DEMO_PRESET.ownerPhone,
      friendName,
      friendPhone,
    };
  }

  // Freeform single sentence pact
  const deadlineMinutes = parseDeadlineMinutes(trimmed);
  const stakeSol = parseStakeSol(trimmed);
  const goalClean = trimmed
    .replace(/^(lock|stake|pact|goal)\s*[:=-]?\s*/i, "")
    .slice(0, 110)
    .trim();

  return {
    goal: goalClean || DEMO_PRESET.goal,
    deadlineMinutes,
    stakeSol,
    confession: DEMO_PRESET.confession,
    ownerPhone: senderFallback.startsWith("+")
      ? senderFallback
      : DEMO_PRESET.ownerPhone,
    friendName: DEMO_PRESET.friendName,
    friendPhone: DEMO_PRESET.friendPhone,
  };
}

export async function runBrain(req: BrainRequest): Promise<BrainResponse> {
  const channel: MessageChannel = req.channel === "linq" ? "linq" : "web";
  const rawSender = req.sender?.trim() || "web-tester";
  const senderHash = hashSenderId(rawSender);
  registerSender(senderHash);

  if (channel === "linq") {
    void reportLinqUserToMerryShipmas(senderHash);
  }

  const msg = (req.message || "").trim();
  const upper = msg.toUpperCase();

  // 1. START / onboarding
  if (!msg || /^(START|HI|HELLO|HELP|MENU)$/i.test(upper)) {
    const reply =
      'North Pole Escrow Desk. Send your pact in one line: Goal | 1m/15m/1h | 0.1 SOL | Confession: ... | Friend: Alex +1 555-0199. Or reply DEMO to lock a sample case now.';
    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: msg || "START",
      outboundRaw: reply,
      action: "START",
    });
    return {
      ok: true,
      action: "START",
      reply,
      counts: getCounts(),
      turn,
    };
  }

  // 2. PROOF / pass flow
  if (
    /^PROOF\b/i.test(msg) ||
    Boolean(req.proofImageDataUrl) ||
    /^(DONE|FINISHED|CLEARED|SENT PROOF)\b/i.test(msg)
  ) {
    const target = req.ransomId
      ? getRansomById(req.ransomId)
      : getLatestLockedForSender(senderHash);

    if (!target) {
      const reply =
        "No locked case found on your line. Reply START or DEMO to open a ransom first.";
      const turn = appendTurn({
        channel,
        senderHash,
        inboundRaw: msg,
        outboundRaw: reply,
        action: "STATUS",
      });
      return {
        ok: true,
        action: "STATUS",
        reply,
        counts: getCounts(),
        turn,
      };
    }

    const caption =
      req.proofCaption?.trim() ||
      msg.replace(/^PROOF\s*[:=-]?\s*/i, "").trim() ||
      "Photo proof submitted via thread.";

    const updated = await passRansom(target.id, {
      proofCaption: caption,
      proofImageDataUrl: req.proofImageDataUrl,
    });
    const publicCase = updated ? toPublicRansom(updated) : undefined;
    const dossierUrl = `/ransom/${target.id}`;
    const reply = updated?.proofResult
      ? `Case ${target.id} CLEARED. ${updated.proofResult.santaReply} Dossier: ${dossierUrl}`
      : `Case ${target.id} CLEARED. Dossier: ${dossierUrl}`;

    const turn = appendTurn({
      channel,
      senderHash,
      inboundRaw: msg,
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

  // 3. FAIL / slash + leak + diss track flow
  if (/^(FAIL|FAIL NOW|QUIT|GIVE UP|LEAK|SURRENDER)\b/i.test(msg)) {
    const target = req.ransomId
      ? getRansomById(req.ransomId)
      : getLatestLockedForSender(senderHash);

    if (!target) {
      const reply =
        "No active ransom to slash. Reply DEMO to lock a sample case, then test FAIL or PROOF.";
      const turn = appendTurn({
        channel,
        senderHash,
        inboundRaw: msg,
        outboundRaw: reply,
        action: "STATUS",
      });
      return {
        ok: true,
        action: "STATUS",
        reply,
        counts: getCounts(),
        turn,
      };
    }

    const updated = await failRansom(target.id);
    const publicCase = updated ? toPublicRansom(updated) : undefined;
    const dossierUrl = `/ransom/${target.id}`;
    const openingBar = updated?.dissTrack?.bars[0] || "";
    const reply = `Case ${target.id} LEAKED. ${target.stakeSol} SOL slashed to ${target.friendName} (claim ${updated?.claimCode}). Diss track live: "${openingBar}" Dossier: ${dossierUrl}`;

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
      counts: getCounts(),
      turn,
    };
  }

  // 4. STATUS
  if (/^STATUS\b/i.test(msg)) {
    const target = req.ransomId
      ? getRansomById(req.ransomId)
      : getLatestLockedForSender(senderHash);
    const reply = target
      ? `Case ${target.id}: ${target.status}. Goal: "${target.goal}" (${target.stakeSol} SOL). Dossier: /ransom/${target.id}`
      : "No active case on file. Reply START or DEMO to lock one.";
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

  // 5. CREATE / lock new ransom from pact text or DEMO
  const parsed = parsePactFromText(msg, rawSender);
  const created = createRansom({
    ...parsed,
    channel,
  });
  const dossierUrl = `/ransom/${created.ransom.id}`;
  const reply = `Case ${created.ransom.id} LOCKED. ${created.ransom.stakeSol} SOL escrowed on "${created.ransom.goal}" (${created.ransom.deadlineMinutes}m). Reply PROOF to clear or FAIL to trigger the leak. Dossier: ${dossierUrl}`;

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
