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
  cachedConfession?: string;
}

function formatCountdown(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function createSampleProofDataUrl(ransomId: string, goal: string): string {
  const safeGoal = goal.replace(/[<>&"']/g, "").slice(0, 38);
  const stamp = new Date().toISOString().slice(0, 19) + "Z";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="280" viewBox="0 0 520 280">
    <rect width="520" height="280" fill="#F7EAD7" stroke="#8C6239" stroke-width="6"/>
    <rect x="18" y="18" width="484" height="244" fill="none" stroke="#1A100A" stroke-dasharray="6 4" stroke-width="2"/>
    <text x="36" y="62" font-family="monospace" font-size="14" font-weight="bold" fill="#6B503B">SAMPLE PHOTO PROOF · ${ransomId}</text>
    <text x="36" y="114" font-family="monospace" font-size="22" font-weight="bold" fill="#1A100A">${safeGoal}</text>
    <text x="36" y="154" font-family="monospace" font-size="14" fill="#1A100A">CAPTURED: ${stamp}</text>
    <text x="36" y="182" font-family="monospace" font-size="13" fill="#6B503B">SUBMITTED BEFORE ZERO</text>
    <rect x="330" y="190" width="150" height="44" fill="#4CD4A9" stroke="#070402" stroke-width="3"/>
    <text x="405" y="218" text-anchor="middle" font-family="monospace" font-size="18" font-weight="bold" fill="#130C08">PROOF OK</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function DossierClient({
  initialRansom,
  initialCounts,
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
  const [copiedLink, setCopiedLink] = useState(false);
  const [showClaimPreview, setShowClaimPreview] = useState(false);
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
    if (file.size > 1_200_000) {
      setError("Keep proof images under 1.2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProofImageDataUrl(reader.result);
        setProofFileName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProof = async (useSample: boolean) => {
    if (busy || ransom.status !== "LOCKED") return;
    setBusy("proof");
    setError(null);

    const img = useSample
      ? createSampleProofDataUrl(ransom.id, ransom.goal)
      : proofImageDataUrl || createSampleProofDataUrl(ransom.id, ransom.goal);
    const caption =
      proofCaption.trim() ||
      (useSample
        ? `Sample photo proof attached for "${ransom.goal}".`
        : proofFileName
        ? `Uploaded ${proofFileName} as proof.`
        : `Photo proof submitted for "${ransom.goal}".`);

    try {
      const res = await fetch(`/api/ransoms/${ransom.id}/proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proofCaption: caption,
          proofImageDataUrl: img,
          fallbackCase: buildFallbackPayload(),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        ransom?: PublicRansomCase;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ransom) {
        setError(data.error || "Could not verify proof.");
        return;
      }
      playStamp("CLEARED");
      saveClientRansom(data.ransom);
      setRansom(data.ransom);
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

  const santaMood: SantaMood =
    ransom.status === "CLEARED"
      ? "nice"
      : ransom.status === "LEAKED"
      ? "evil"
      : "watching";

  const rudolphMood: RudolphMood =
    ransom.status === "LEAKED"
      ? "hyped"
      : ransom.status === "CLEARED"
      ? "bored"
      : "snitch";

  const santaLine =
    ransom.status === "CLEARED"
      ? `Fine. Proof accepted for "${ransom.goal}". Your ${ransom.stakeSol} SOL is unlocked.`
      : ransom.status === "LEAKED"
      ? `Time ran out. ${ransom.stakeSol} SOL wired to ${ransom.friendName}. Secret unsealed.`
      : `Clock is ticking on "${ransom.goal}". Send proof before zero or ${ransom.friendName} gets paid.`;

  const rudolphLine =
    ransom.status === "LEAKED"
      ? `LEAKED! Diss tape mastered and dropped below. Hit Play and weep.`
      : ransom.status === "CLEARED"
      ? `Ugh. You actually passed. Shelving the 92 BPM diss beat for next time.`
      : `Mic is hot and ${ransom.friendName}'s number is queued. Go ahead, flake.`;

  return (
    <main className="relative z-10 mx-auto max-w-[1280px] px-4 py-4">
      <StatusBar counts={initialCounts} compactBackHref="/" />

      {/* Case Banner + Telemetry */}
      <section className="noir-card mt-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#8C6239]/50 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-pixel text-[10px] uppercase text-[#F5B841]">
                CASE FILE · {ransom.id}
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

        {/* Santa & Rudolph Duo Reaction Row */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="noir-card-raised p-3.5">
            <PixelSanta mood={santaMood} defaultLine={santaLine} compact />
          </div>
          <div className="noir-card-raised p-3.5">
            <PixelRudolph
              mood={rudolphMood}
              defaultLine={rudolphLine}
              alertActive={ransom.status === "LEAKED"}
              compact
            />
          </div>
        </div>

        {/* 3-Tile Telemetry Bar */}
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
              Staked SOL
            </p>
            <p className="tabular-mono mt-1 font-pixel text-2xl font-bold text-[#F7EAD7]">
              {ransom.stakeSol} SOL
            </p>
            <p className="mt-0.5 text-[10px] text-[#B8A38C]">
              {ransom.solana.status}
            </p>
          </div>

          <div className="noir-inset p-3">
            <p className="font-pixel text-[9px] uppercase text-[#B8A38C]">
              Beneficiary on Fail
            </p>
            <p className="mt-1 text-lg font-bold text-[#F7EAD7]">
              {ransom.friendName}
            </p>
            <p className="tabular-mono text-[10px] text-[#B8A38C]">
              {ransom.friendPhoneMasked}
            </p>
          </div>
        </div>
      </section>

      {/* Active Pass / Fail Controls */}
      {ransom.status === "LOCKED" && (
        <section className="noir-card mt-4 p-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="md:col-span-7 md:border-r md:border-dashed md:border-[#8C6239]/60 md:pr-5">
              <p className="font-pixel text-xs font-bold uppercase text-[#4CD4A9]">
                Pass · Prove It Before Zero
              </p>
              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="pixel-btn cursor-pointer bg-[#261912] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#F5B841] hover:bg-[#38251B]">
                    {proofFileName ? "Swap Photo" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofFile}
                      className="sr-only"
                    />
                  </label>
                  {proofFileName && (
                    <span className="truncate text-xs text-[#B8A38C]">
                      {proofFileName}
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={proofCaption}
                  onChange={(e) => setProofCaption(e.target.value)}
                  placeholder="Optional note (e.g. 20 push-ups done)"
                  className="w-full border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#4CD4A9]"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleSubmitProof(false)}
                    className="pixel-btn bg-[#4CD4A9] px-4 py-2 font-pixel text-[10px] font-bold uppercase text-[#130C08]"
                  >
                    {busy === "proof" ? "Checking..." : "Send Photo Proof"}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleSubmitProof(true)}
                    className="pixel-btn bg-[#F5B841] px-3 py-2 font-pixel text-[10px] font-bold uppercase text-[#130C08]"
                  >
                    Use Sample Proof
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between md:col-span-5">
              <div>
                <p className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
                  Fail · Flake Out Now
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#B8A38C]">
                  Unseal the secret, wire {ransom.stakeSol} SOL to{" "}
                  {ransom.friendName}, and let Rudolph drop the diss tape right
                  now.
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

      {error && (
        <p className="mt-4 border-2 border-[#D9383A] bg-[#D9383A]/15 px-4 py-2 text-xs font-bold text-[#F7EAD7]">
          {error}
        </p>
      )}

      {/* Two-Column Dossier Content */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {/* Confession Exhibit */}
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

          {ransom.status === "CLEARED" && ransom.proofImageDataUrl && (
            <section className="noir-card p-5">
              <p className="font-pixel text-xs font-bold uppercase text-[#4CD4A9]">
                Accepted Photo Proof
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ransom.proofImageDataUrl}
                alt="Submitted proof"
                className="mt-3 max-h-64 w-full border-2 border-[#8C6239] bg-[#100906] object-contain"
              />
              {ransom.proofCaption && (
                <p className="mt-2 text-xs text-[#B8A38C]">
                  {ransom.proofCaption}
                </p>
              )}
            </section>
          )}

          {ransom.status === "LEAKED" && ransom.claimCode && (
            <section className="noir-card p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/50 pb-2">
                <p className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
                  Payout Slashed to {ransom.friendName}
                </p>
                <span className="border-2 border-[#070402] bg-[#F5B841] px-2 py-0.5 font-pixel text-[10px] font-bold text-[#130C08]">
                  {ransom.claimCode}
                </span>
              </div>

              <dl className="mt-3 space-y-1.5">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#B8A38C]">AMOUNT</dt>
                  <dd className="tabular-mono font-bold text-[#F5B841]">
                    {ransom.stakeSol} SOL
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#B8A38C]">RECIPIENT</dt>
                  <dd className="font-semibold text-[#F7EAD7]">
                    {ransom.friendName} ({ransom.friendPhoneMasked})
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#B8A38C]">SOLSCAN</dt>
                  <dd>
                    <a
                      href={ransom.solana.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="tabular-mono font-bold text-[#4CD4A9] underline hover:text-[#F5B841]"
                    >
                      {ransom.solana.txSignature.slice(0, 16)}...
                    </a>
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowClaimPreview((v) => !v);
                }}
                className="pixel-btn mt-3 w-full bg-[#261912] px-3 py-2 font-pixel text-[10px] font-bold uppercase text-[#F5B841]"
              >
                {showClaimPreview
                  ? "Hide Friend Claim Slip"
                  : "Preview Friend Claim Slip"}
              </button>

              {showClaimPreview && (
                <div className="noir-parchment mt-3 p-3">
                  <p className="font-pixel text-[10px] font-bold uppercase text-[#D9383A]">
                    CLAIM CODE: {ransom.claimCode}
                  </p>
                  <p className="mt-1 text-[#1A100A]">
                    {ransom.friendName}, your friend folded on &ldquo;
                    {ransom.goal}&rdquo;. Demo payout of {ransom.stakeSol} SOL
                    is reserved under this claim code.
                  </p>
                </div>
              )}
            </section>
          )}

          {(ransom.dissTrack || ransom.receipt) && (
            <DissReceipt
              ransomId={ransom.id}
              dissTrack={ransom.dissTrack}
              receipt={ransom.receipt}
              solana={ransom.solana}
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
                Escrow Record
              </span>
              <a
                href={ransom.solana.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="tabular-mono text-[#4CD4A9] underline underline-offset-4 hover:text-[#F5B841]"
              >
                TX {ransom.solana.txSignature.slice(0, 14)}...
              </a>
            </div>
            <div className="tabular-mono mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-[#B8A38C]">
              <span>Status: {ransom.solana.status}</span>
              <span>
                Vault: {ransom.solana.escrowPubkey.slice(0, 8)}...
                {ransom.solana.escrowPubkey.slice(-6)}
              </span>
            </div>

            <SoundboardStrip variant="inline" />
          </section>
        </div>
      </div>
    </main>
  );
}
