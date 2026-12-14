"use client";

import { useEffect, useRef, useState } from "react";
import { loadClientRansom, saveClientRansom } from "@/lib/clientCache";
import { playClick, playStamp } from "@/lib/sfx";
import type { PublicRansomCase, StoreCounts } from "@/lib/types";
import { DissReceipt } from "./DissReceipt";
import { MockThread } from "./MockThread";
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
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#8C6239]/50 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-pixel text-[10px] uppercase text-[#F5B841]">
                CASE FILE · {ransom.id} · {ransom.heatLevel} HEAT
              </span>
              <button
                type="button"
                onClick={handleCopyDossierLink}
                className="font-pixel text-[9px] uppercase text-[#4CD4A9] underline decoration-dotted underline-offset-4 hover:text-[#F5B841]"
              >
                {copiedLink ? "Link Copied!" : "Copy Public Link"}
              </button>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-[#F7EAD7] sm:text-2xl">
              {ransom.goal}
            </h1>
          </div>
          <StatusStamp status={ransom.status} size="lg" />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="noir-card-raised p-3.5">
            <PixelSanta mood={santaMood} defaultLine={santaLine} compact />
          </div>
          <div className="noir-card-raised p-3.5">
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

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#8C6239]/50 pt-4 sm:grid-cols-3">
          <div className="noir-inset p-3">
            <p className="font-pixel text-[9px] uppercase text-[#B8A38C]">
              Countdown
            </p>
            <p
              className={`tabular-mono mt-1 font-pixel text-2xl font-bold ${
                ransom.status === "LEAKED"
                  ? "text-[#D9383A]"
                  : ransom.status === "CLEARED"
                  ? "text-[#4CD4A9]"
                  : "text-[#F5B841]"
              }`}
            >
              {ransom.status === "LOCKED"
                ? formatCountdown(remainingMs)
                : "00:00"}
            </p>
          </div>

          <div className="noir-inset p-3">
            <p className="font-pixel text-[9px] uppercase text-[#B8A38C]">
              Ransom Stakes
            </p>
            <p className="mt-1 font-pixel text-lg font-bold text-[#F7EAD7]">
              {ransom.heatLevel} CONFESSION
            </p>
            <p className="mt-0.5 text-[10px] text-[#B8A38C]">
              + Custom AI Diss Track
            </p>
          </div>

          <div className="noir-inset p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Witness
              </p>
              <span
                className={`font-pixel text-[8px] uppercase ${
                  ransom.witnessVerified
                    ? "text-[#4CD4A9]"
                    : "text-[#F5B841]"
                }`}
              >
                {ransom.witnessVerified ? "LIVE VERIFIED" : "SOLO / INVITE"}
              </span>
            </div>
            <p className="mt-1 text-lg font-bold text-[#F7EAD7]">
              {witnessCardName}
            </p>
            <button
              type="button"
              onClick={handleCopyWitnessInvite}
              className="mt-0.5 font-pixel text-[9px] uppercase text-[#4CD4A9] underline underline-offset-2 hover:text-[#F5B841]"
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
            <div className="md:col-span-7 md:border-r md:border-dashed md:border-[#8C6239]/60 md:pr-5">
              <p className="font-pixel text-xs font-bold uppercase text-[#4CD4A9]">
                Pass · Upload Real Photo Proof (AI Vision Check)
              </p>
              <p className="mt-1 text-[11px] text-[#B8A38C]">
                Santa inspects your actual image. Fake or unrelated photos get
                rejected and mocked.
              </p>

              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="pixel-btn cursor-pointer bg-[#261912] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#F5B841] hover:bg-[#38251B]">
                    {proofFileName ? "Swap Photo" : "Upload Real Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofFile}
                      className="sr-only"
                    />
                  </label>
                  {proofFileName && (
                    <span className="truncate text-xs text-[#F7EAD7]">
                      {proofFileName}
                    </span>
                  )}
                </div>

                {proofImageDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={proofImageDataUrl}
                    alt="Selected proof preview"
                    className="max-h-36 w-auto border-2 border-[#8C6239] bg-[#100906]"
                  />
                )}

                <input
                  type="text"
                  value={proofCaption}
                  onChange={(e) => setProofCaption(e.target.value)}
                  placeholder="Optional note (e.g. Just finished 20 push-ups)"
                  className="w-full border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#4CD4A9]"
                />

                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleSubmitProof()}
                  className="pixel-btn bg-[#4CD4A9] px-4 py-2 font-pixel text-[10px] font-bold uppercase text-[#130C08]"
                >
                  {busy === "proof"
                    ? "Santa Is Inspecting..."
                    : "Verify Proof With Santa"}
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between md:col-span-5">
              <div>
                <p className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
                  Fail · Flake Out Now
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#B8A38C]">
                  Skip the countdown. Unseal the secret, trigger{" "}
                  {ransom.witnessVerified
                    ? `a live iMessage alert to ${ransom.friendName}`
                    : `a shareable roast slip for ${ransom.friendName}`}
                  , and let Rudolph drop your diss track.
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleFail()}
                className="pixel-btn mt-4 w-full bg-[#D9383A] px-4 py-2.5 font-pixel text-xs font-bold uppercase text-[#F7EAD7] hover:bg-[#E8484A]"
              >
                {busy === "fail" ? "Snitching..." : "FLAKE OUT (LEAK IT)"}
              </button>
            </div>
          </div>
        </section>
      )}

      {rejectionNotice && ransom.status === "LOCKED" && (
        <div className="mt-4 border-2 border-[#D9383A] bg-[#D9383A]/15 p-4 text-xs">
          <p className="font-pixel text-[10px] font-bold uppercase text-[#FF7B7D]">
            PROOF REJECTED · STILL LOCKED
          </p>
          <p className="mt-1 text-[#F7EAD7]">{rejectionNotice}</p>
          {ransom.proofResult?.observed && (
            <p className="mt-1 text-[11px] text-[#B8A38C]">
              Santa saw: {ransom.proofResult.observed}
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 border-2 border-[#D9383A] bg-[#D9383A]/15 px-4 py-2 text-xs font-bold text-[#F7EAD7]">
          {error}
        </p>
      )}

      {/* Two-Column Dossier Content */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <section className="noir-card p-5">
            <div className="flex items-center justify-between border-b border-[#8C6239]/50 pb-2">
              <h2 className="font-pixel text-sm font-bold uppercase text-[#F5B841]">
                Confession Vault
              </h2>
              <span
                className={`border border-black px-2 py-0.5 font-pixel text-[9px] font-bold uppercase ${
                  ransom.confessionRedacted
                    ? "bg-[#261912] text-[#F5B841]"
                    : "bg-[#D9383A] text-[#F7EAD7]"
                }`}
              >
                {ransom.confessionRedacted ? "SEALED" : "UNSEALED"}
              </span>
            </div>

            {ransom.confessionRedacted ? (
              <div className="noir-inset mt-3 border-dashed p-4">
                <p className="select-none text-sm blur-[5px]">
                  This secret stays locked until the clock hits zero or Flake
                  Out is pressed.
                </p>
                <p className="mt-1 font-pixel text-[9px] uppercase text-[#B8A38C]">
                  LOCKED UNTIL ZERO OR FAIL
                </p>
              </div>
            ) : (
              <div className="noir-parchment mt-3 border-[#D9383A] p-4">
                <p className="text-base font-bold leading-snug text-[#1A100A]">
                  &ldquo;{ransom.confession}&rdquo;
                </p>
                {ransom.confessionImageDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ransom.confessionImageDataUrl}
                    alt="Unsealed collateral exhibit"
                    className="mt-3 max-h-56 w-auto border-2 border-[#070402]"
                  />
                )}
              </div>
            )}
          </section>

          {ransom.status === "CLEARED" && (
            <section className="noir-card p-5">
              <p className="font-pixel text-xs font-bold uppercase text-[#4CD4A9]">
                Verified Photo Proof
              </p>
              {ransom.proofImageDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ransom.proofImageDataUrl}
                  alt="Verified proof"
                  className="mt-3 max-h-64 w-full border-2 border-[#8C6239] bg-[#100906] object-contain"
                />
              )}
              {ransom.proofResult?.observed && (
                <p className="mt-2.5 text-xs text-[#F7EAD7]">
                  <span className="font-pixel text-[9px] uppercase text-[#4CD4A9]">
                    SANTA SAW:{" "}
                  </span>
                  {ransom.proofResult.observed}
                </p>
              )}
              {ransom.proofCaption && (
                <p className="mt-1 text-xs text-[#B8A38C]">
                  {ransom.proofCaption}
                </p>
              )}
            </section>
          )}

          {ransom.status === "LEAKED" && ransom.friendBetrayalText && (
            <section className="noir-card p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/50 pb-2">
                <p className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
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
                  className="pixel-btn bg-[#F5B841] px-2.5 py-1 font-pixel text-[9px] font-bold uppercase text-[#130C08]"
                >
                  {copiedRoast ? "Copied Roast!" : "Copy Roast Text"}
                </button>
              </div>
              <pre className="noir-inset mt-3 whitespace-pre-wrap p-3 font-mono text-xs leading-relaxed text-[#F7EAD7]">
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

          <section className="noir-card p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/50 pb-2">
              <span className="font-pixel text-[11px] font-bold uppercase text-[#F5B841]">
                Witness Protocol
              </span>
              <span className="font-pixel text-[9px] uppercase text-[#4CD4A9]">
                {ransom.witnessCode}
              </span>
            </div>
            <p className="mt-2.5 leading-relaxed text-[#B8A38C]">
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
