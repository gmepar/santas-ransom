"use client";

import { useEffect, useRef, useState } from "react";
import { loadClientRansom, saveClientRansom } from "@/lib/clientCache";
import { playClick, playStamp } from "@/lib/sfx";
import type { PublicRansomCase, StoreCounts } from "@/lib/types";
import { DissReceipt } from "./DissReceipt";
import { MockThread } from "./MockThread";
import {
  IconCamera,
  IconPadlock,
  IconScroll,
  IconSkull,
  IconTrophy,
} from "./PixelIcons";
import { PixelRudolph, type RudolphMood } from "./PixelRudolph";
import { PixelSanta, type SantaMood } from "./PixelSanta";
import { SoundboardStrip } from "./SoundboardStrip";
import { StatusBar } from "./StatusBar";
import { StatusStamp } from "./StatusStamp";

interface DossierClientProps {
  initialRansom: PublicRansomCase;
  initialCounts: StoreCounts;
  linqNumber: string;
  cachedConfession?: string;
}

function formatCountdown(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function DossierClient({
  initialRansom,
  initialCounts,
  linqNumber,
  cachedConfession,
}: DossierClientProps) {
  const [ransom, setRansom] = useState<PublicRansomCase>(initialRansom);
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (initialRansom.status !== "LOCKED") return 0;
    return Math.max(0, Date.parse(initialRansom.expiresAt) - Date.now());
  });

  const [proofCaption, setProofCaption] = useState("");
  const [proofImageDataUrl, setProofImageDataUrl] = useState<
    string | undefined
  >(undefined);
  const [proofFileName, setProofFileName] = useState("");
  const [busy, setBusy] = useState<"proof" | "fail" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectionNotice, setRejectionNotice] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWitness, setCopiedWitness] = useState(false);
  const [copiedRoast, setCopiedRoast] = useState(false);
  const autoFailedRef = useRef(false);

  const buildFallbackPayload = () => {
    const local = loadClientRansom(ransom.id);
    return {
      ...ransom,
      rawConfession: cachedConfession || local?.rawConfession,
    };
  };

  const handleFail = async () => {
    if (busy || ransom.status !== "LOCKED") return;
    setBusy("fail");
    setError(null);
    setRejectionNotice(null);
    try {
      const res = await fetch(`/api/ransoms/${ransom.id}/fail`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fallbackCase: buildFallbackPayload() }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        ransom?: PublicRansomCase;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ransom) {
        setError(data.error || "Could not trigger fail flow.");
        return;
      }
      playStamp("LEAKED");
      saveClientRansom(data.ransom);
      setRansom(data.ransom);
      setRemainingMs(0);
    } catch {
      setError("Network error while triggering fail flow.");
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    if (ransom.status !== "LOCKED") return;
    const tick = () => {
      const left = Math.max(0, Date.parse(ransom.expiresAt) - Date.now());
      setRemainingMs(left);
      if (left <= 0 && !autoFailedRef.current) {
        autoFailedRef.current = true;
        void handleFail();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ransom.status, ransom.expiresAt, ransom.id]);

  const handleProofFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("Keep proof images under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProofImageDataUrl(reader.result);
        setProofFileName(file.name);
        setError(null);
        setRejectionNotice(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProof = async () => {
    if (busy || ransom.status !== "LOCKED") return;
    if (!proofImageDataUrl && !proofCaption.trim()) {
      setError("Upload a real photo (or write a proof note) first.");
      return;
    }
    setBusy("proof");
    setError(null);
    setRejectionNotice(null);

    const caption =
      proofCaption.trim() ||
      (proofFileName
        ? `Uploaded ${proofFileName} as proof.`
        : `Photo proof submitted for "${ransom.goal}".`);

    try {
      const res = await fetch(`/api/ransoms/${ransom.id}/proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proofCaption: caption,
          proofImageDataUrl,
          fallbackCase: buildFallbackPayload(),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        passed?: boolean;
        ransom?: PublicRansomCase;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ransom) {
        setError(data.error || "Could not verify proof.");
        return;
      }
      saveClientRansom(data.ransom);
      setRansom(data.ransom);
      if (data.ransom.status === "CLEARED") {
        playStamp("CLEARED");
      } else {
        playStamp("LEAKED");
        setRejectionNotice(
          data.ransom.proofResult?.santaReply ||
            "Santa rejected your photo proof. Try again before zero."
        );
      }
    } catch {
      setError("Network error while submitting proof.");
    } finally {
      setBusy(null);
    }
  };

  const handleCopyDossierLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      playClick();
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyWitnessInvite = async () => {
    const invite = `Join as my live witness on Santa's Ransom ("${ransom.goal}"): text START then "${ransom.witnessCode}" to ${linqNumber}.`;
    try {
      await navigator.clipboard.writeText(invite);
      playClick();
      setCopiedWitness(true);
      setTimeout(() => setCopiedWitness(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyShareableRoast = async () => {
    const text = `${ransom.friendBetrayalText || ""}\nCase: ${window.location.href}`;
    try {
      await navigator.clipboard.writeText(text);
      playClick();
      setCopiedRoast(true);
      setTimeout(() => setCopiedRoast(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const santaMood: SantaMood =
    ransom.status === "CLEARED"
      ? "nice"
      : ransom.status === "LEAKED" || Boolean(rejectionNotice)
      ? "evil"
      : "watching";

  const rudolphMood: RudolphMood =
    ransom.status === "LEAKED" || Boolean(rejectionNotice)
      ? "hyped"
      : ransom.status === "CLEARED"
      ? "bored"
      : "snitch";

  const hasNamedFriend =
    ransom.friendName.trim().length > 0 &&
    ransom.friendName.trim().toLowerCase() !== "a friend";
  const witnessCardName = hasNamedFriend
    ? ransom.friendName
    : ransom.witnessVerified
    ? "Live Witness"
    : "A Friend";

  const santaLine =
    rejectionNotice ||
    (ransom.status === "CLEARED"
      ? ransom.proofResult?.santaReply ||
        `Fine. Proof verified for "${ransom.goal}". Your confession stays sealed.`
      : ransom.status === "LEAKED"
      ? `Time ran out on "${ransom.goal}". Confession unsealed and Rudolph dropped the track.`
      : `Clock is ticking on "${ransom.goal}". Send a real photo proving it, or ${hasNamedFriend ? ransom.friendName : "your friend"} gets your confession.`);

  const rudolphLine =
    rejectionNotice
      ? "Caught trying to spoof Santa Vision! Still warming up your diss beat."
      : ransom.status === "LEAKED"
      ? "LEAKED! Diss tape mastered and dropped below. Hit Play and weep."
      : ransom.status === "CLEARED"
      ? "Ugh. You actually proved it. Shelving the diss track for next time."
      : ransom.witnessVerified
      ? `${hasNamedFriend ? ransom.friendName : "Your witness"} is live on the wiretap. One slip and I send the leak.`
      : `Have ${hasNamedFriend ? ransom.friendName : "a friend"} text "${ransom.witnessCode}" to ${linqNumber} for live iMessage snitching.`;

  return (
    <main className="relative z-10 mx-auto max-w-[1280px] px-4 py-4">
      <StatusBar counts={initialCounts} compactBackHref="/" />

      {/* Case Banner + Duo Reactions + Telemetry */}
      <section className="noir-card mt-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#26355e] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-pixel text-[12px] font-bold uppercase text-[#fbbf24]">
                <IconScroll size={16} />
                CASE FILE · {ransom.id} · {ransom.heatLevel} HEAT
              </span>
              <button
                type="button"
                onClick={handleCopyDossierLink}
                className="font-mono text-[13px] font-bold uppercase text-[#38bdf8] underline decoration-dotted underline-offset-4 hover:text-[#fbbf24]"
              >
                {copiedLink ? "Link Copied!" : "Copy Public Link"}
              </button>
            </div>
            <h1 className="mt-2 font-mono text-[20px] font-bold leading-snug text-[#f8fafc] sm:text-[24px]">
              {ransom.goal}
            </h1>
          </div>
          <StatusStamp status={ransom.status} size="lg" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="noir-card-raised p-4">
            <PixelSanta mood={santaMood} defaultLine={santaLine} compact />
          </div>
          <div className="noir-card-raised p-4">
            <PixelRudolph
              mood={rudolphMood}
              defaultLine={rudolphLine}
              alertActive={
                ransom.status === "LEAKED" || Boolean(rejectionNotice)
              }
              compact
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t-2 border-[#26355e] pt-4 sm:grid-cols-3">
          <div className="noir-inset p-3.5">
            <p className="font-mono text-[12px] font-bold uppercase text-[#cbd5e1]">
              Countdown
            </p>
            <p
              className={`tabular-mono mt-1.5 font-pixel text-[24px] font-bold ${
                ransom.status === "LEAKED"
                  ? "text-[#f43f5e]"
                  : ransom.status === "CLEARED"
                  ? "text-[#34d399]"
                  : "text-[#fbbf24]"
              }`}
            >
              {ransom.status === "LOCKED"
                ? formatCountdown(remainingMs)
                : "00:00"}
            </p>
          </div>

          <div className="noir-inset p-3.5">
            <p className="font-mono text-[12px] font-bold uppercase text-[#cbd5e1]">
              Ransom Stakes
            </p>
            <p className="mt-1.5 font-pixel text-[16px] font-bold text-[#f8fafc]">
              {ransom.heatLevel} SECRET
            </p>
            <p className="mt-1 font-mono text-[13px] text-[#38bdf8]">
              + Custom AI Diss Track
            </p>
          </div>

          <div className="noir-inset p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[12px] font-bold uppercase text-[#cbd5e1]">
                Witness
              </p>
              <span
                className={`font-mono text-[12px] font-bold uppercase ${
                  ransom.witnessVerified
                    ? "text-[#34d399]"
                    : "text-[#fbbf24]"
                }`}
              >
                {ransom.witnessVerified ? "LIVE VERIFIED" : "SOLO / INVITE"}
              </span>
            </div>
            <p className="mt-1 font-mono text-[18px] font-bold text-[#f8fafc]">
              {witnessCardName}
            </p>
            <button
              type="button"
              onClick={handleCopyWitnessInvite}
              className="mt-1 font-mono text-[13px] font-bold text-[#38bdf8] underline underline-offset-2 hover:text-[#fbbf24]"
            >
              {copiedWitness
                ? "Invite Copied!"
                : `Code: ${ransom.witnessCode} (Copy)`}
            </button>
          </div>
        </div>
      </section>

      {/* Active Pass / Fail Controls */}
      {ransom.status === "LOCKED" && (
        <section className="noir-card mt-4 p-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="md:col-span-7 md:border-r-2 md:border-dashed md:border-[#3b4d82] md:pr-5">
              <p className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#34d399]">
                <IconCamera size={16} />
                Pass · Upload Real Photo Proof
              </p>
              <p className="mt-1.5 font-mono text-[13px] leading-[1.5] text-[#cbd5e1]">
                Gemini Vision inspects your actual image. Fake or unrelated
                photos get rejected and mocked.
              </p>

              <div className="mt-3.5 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="pixel-btn inline-flex cursor-pointer items-center gap-2 bg-[#192340] px-3.5 py-2 font-mono text-[13px] font-bold uppercase text-[#fbbf24] hover:bg-[#233158]">
                    <IconCamera size={16} />
                    {proofFileName ? "Swap Photo" : "Upload Real Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofFile}
                      className="sr-only"
                    />
                  </label>
                  {proofFileName && (
                    <span className="truncate font-mono text-[13px] text-[#f8fafc]">
                      {proofFileName}
                    </span>
                  )}
                </div>

                {proofImageDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={proofImageDataUrl}
                    alt="Selected proof preview"
                    className="max-h-40 w-auto border-2 border-[#38bdf8] bg-[#070b17]"
                  />
                )}

                <input
                  type="text"
                  value={proofCaption}
                  onChange={(e) => setProofCaption(e.target.value)}
                  placeholder="Optional note (e.g. Just finished 30 push-ups)"
                  className="pixel-input w-full px-3.5 py-2.5 font-mono text-[13px]"
                />

                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleSubmitProof()}
                  className="pixel-btn bg-[#34d399] px-4 py-2.5 font-pixel text-[12px] font-bold uppercase text-[#040710]"
                >
                  {busy === "proof"
                    ? "Santa Is Inspecting..."
                    : "Verify Proof With Santa"}
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between md:col-span-5">
              <div>
                <p className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#f43f5e]">
                  <IconSkull size={16} />
                  Fail · Flake Out Now
                </p>
                <p className="mt-2 font-mono text-[13px] leading-[1.55] text-[#cbd5e1]">
                  Skip the countdown. Unseal the secret, trigger{" "}
                  {ransom.witnessVerified
                    ? `a live iMessage alert to ${hasNamedFriend ? ransom.friendName : "your witness"}`
                    : `a shareable roast slip for ${hasNamedFriend ? ransom.friendName : "a friend"}`}
                  , and let Rudolph drop your diss track.
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleFail()}
                className="pixel-btn mt-4 inline-flex w-full items-center justify-center gap-2 bg-[#e11d48] px-4 py-3 font-pixel text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#f43f5e]"
              >
                <IconSkull size={16} />
                {busy === "fail" ? "Snitching..." : "FLAKE OUT (LEAK IT)"}
              </button>
            </div>
          </div>
        </section>
      )}

      {rejectionNotice && ransom.status === "LOCKED" && (
        <div className="mt-4 border-2 border-[#f43f5e] bg-[#e11d48]/20 p-4 font-mono text-[13px]">
          <p className="font-pixel text-[12px] font-bold uppercase text-[#fda4af]">
            PROOF REJECTED · STILL LOCKED
          </p>
          <p className="mt-1.5 text-[#f8fafc]">{rejectionNotice}</p>
          {ransom.proofResult?.observed && (
            <p className="mt-1 text-[#cbd5e1]">
              Santa saw: {ransom.proofResult.observed}
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 border-2 border-[#f43f5e] bg-[#e11d48]/20 px-4 py-2.5 font-mono text-[13px] font-bold text-[#f8fafc]">
          {error}
        </p>
      )}

      {/* Two-Column Dossier Content */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <section className="noir-card p-5">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#26355e] pb-2.5">
              <h2 className="inline-flex items-center gap-2 font-pixel text-[16px] font-bold uppercase text-[#fbbf24]">
                <IconPadlock size={18} />
                Confession Vault
              </h2>
              <span
                className={`border-2 border-[#040710] px-2.5 py-0.5 font-mono text-[12px] font-bold uppercase ${
                  ransom.confessionRedacted
                    ? "bg-[#192340] text-[#fbbf24]"
                    : "bg-[#e11d48] text-[#f8fafc]"
                }`}
              >
                {ransom.confessionRedacted ? "SEALED" : "UNSEALED"}
              </span>
            </div>

            {ransom.confessionRedacted ? (
              <div className="noir-inset mt-3.5 p-4">
                <p className="select-none font-mono text-[14px] blur-[5px]">
                  This secret stays locked until the clock hits zero or Flake
                  Out is pressed.
                </p>
                <p className="mt-2 font-mono text-[12px] font-bold uppercase text-[#38bdf8]">
                  LOCKED UNTIL ZERO OR FAIL
                </p>
              </div>
            ) : (
              <div className="noir-parchment mt-3.5 border-[#e11d48] p-4">
                <p className="font-mono text-[16px] font-bold leading-snug text-[#0f172a]">
                  &ldquo;{ransom.confession}&rdquo;
                </p>
                {ransom.confessionImageDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ransom.confessionImageDataUrl}
                    alt="Unsealed collateral exhibit"
                    className="mt-3 max-h-56 w-auto border-2 border-[#040710]"
                  />
                )}
              </div>
            )}
          </section>

          {ransom.status === "CLEARED" && (
            <section className="noir-card p-5">
              <p className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#34d399]">
                <IconTrophy size={16} />
                Verified Photo Proof
              </p>
              {ransom.proofImageDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ransom.proofImageDataUrl}
                  alt="Verified proof"
                  className="mt-3 max-h-64 w-full border-2 border-[#38bdf8] bg-[#070b17] object-contain"
                />
              )}
              {ransom.proofResult?.observed && (
                <p className="mt-3 font-mono text-[13px] text-[#f8fafc]">
                  <span className="font-bold uppercase text-[#34d399]">
                    SANTA SAW:{" "}
                  </span>
                  {ransom.proofResult.observed}
                </p>
              )}
              {ransom.proofCaption && (
                <p className="mt-1.5 font-mono text-[13px] text-[#cbd5e1]">
                  {ransom.proofCaption}
                </p>
              )}
            </section>
          )}

          {ransom.status === "LEAKED" && ransom.friendBetrayalText && (
            <section className="noir-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#26355e] pb-2.5">
                <p className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#f43f5e]">
                  <IconSkull size={16} />
                  {ransom.witnessVerified
                    ? hasNamedFriend
                      ? `Dispatched to Witness ${ransom.friendName}`
                      : "Dispatched to Live Witness"
                    : hasNamedFriend
                    ? `Shareable Exposure Slip for ${ransom.friendName}`
                    : "Shareable Exposure Slip"}
                </p>
                <button
                  type="button"
                  onClick={handleCopyShareableRoast}
                  className="pixel-btn bg-[#fbbf24] px-3 py-1.5 font-mono text-[12px] font-bold uppercase text-[#040710]"
                >
                  {copiedRoast ? "Copied Roast!" : "Copy Roast Text"}
                </button>
              </div>
              <pre className="noir-inset mt-3.5 whitespace-pre-wrap p-3.5 font-mono text-[13px] leading-[1.55] text-[#f8fafc]">
                {ransom.friendBetrayalText}
              </pre>
            </section>
          )}

          {(ransom.dissTrack || ransom.receipt) && (
            <DissReceipt
              ransomId={ransom.id}
              dissTrack={ransom.dissTrack}
              receipt={ransom.receipt}
            />
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <MockThread
            messages={ransom.thread}
            ownerPhoneMasked={ransom.ownerPhoneMasked}
          />

          <section className="noir-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#26355e] pb-2.5">
              <span className="font-pixel text-[12px] font-bold uppercase text-[#fbbf24]">
                Witness Protocol
              </span>
              <span className="font-mono text-[13px] font-bold uppercase text-[#34d399]">
                {ransom.witnessCode}
              </span>
            </div>
            <p className="mt-3 font-mono text-[13px] leading-[1.55] text-[#cbd5e1]">
              {ransom.witnessVerified
                ? `${hasNamedFriend ? ransom.friendName : "Your witness"} verified via iMessage. Real betrayal alerts deliver straight to their chat thread.`
                : `Solo mode active. To enable live friend snitching, have ${hasNamedFriend ? ransom.friendName : "a friend"} text START then "${ransom.witnessCode}" to ${linqNumber}.`}
            </p>

            <SoundboardStrip variant="inline" />
          </section>
        </div>
      </div>
    </main>
  );
}
