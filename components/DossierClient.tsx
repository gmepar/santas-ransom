"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { loadClientRansom, saveClientRansom } from "@/lib/clientCache";
import {
  isSfxEnabled,
  playClick,
  playStamp,
  setSfxEnabled,
  subscribeSfx,
} from "@/lib/sfx";
import type { PublicRansomCase } from "@/lib/types";
import { DissReceipt } from "./DissReceipt";
import { MockThread } from "./MockThread";
import { PixelSanta, type SantaMood } from "./PixelSanta";
import { SoundboardStrip } from "./SoundboardStrip";
import { StatusStamp } from "./StatusStamp";

interface DossierClientProps {
  initialRansom: PublicRansomCase;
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
    <rect width="520" height="280" fill="#FAF5E8" stroke="#000000" stroke-width="6"/>
    <rect x="18" y="18" width="484" height="244" fill="none" stroke="#000000" stroke-dasharray="6 4" stroke-width="2"/>
    <text x="36" y="62" font-family="monospace" font-size="14" font-weight="bold" fill="#4A5550">SAMPLE PHOTO PROOF · ${ransomId}</text>
    <text x="36" y="114" font-family="monospace" font-size="22" font-weight="bold" fill="#0B0F0E">${safeGoal}</text>
    <text x="36" y="154" font-family="monospace" font-size="14" fill="#0B0F0E">CAPTURED: ${stamp}</text>
    <text x="36" y="182" font-family="monospace" font-size="13" fill="#4A5550">SUBMITTED BEFORE ZERO</text>
    <rect x="330" y="190" width="150" height="44" fill="#2EC4B6" stroke="#000000" stroke-width="3"/>
    <text x="405" y="218" text-anchor="middle" font-family="monospace" font-size="18" font-weight="bold" fill="#0B0F0E">PROOF OK</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function DossierClient({
  initialRansom,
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

  const sfxOn = useSyncExternalStore(
    subscribeSfx,
    () => isSfxEnabled(),
    () => true
  );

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

  const santaStatusLine =
    ransom.status === "CLEARED"
      ? `Fine. Proof accepted for "${ransom.goal}". Your ${ransom.stakeSol} SOL is refunded.`
      : ransom.status === "LEAKED"
      ? `Clock hit zero. ${ransom.stakeSol} SOL wired to ${ransom.friendName}, secret unsealed, diss tape ready.`
      : `Clock is ticking on "${ransom.goal}". Drop photo proof before zero or ${ransom.friendName} gets paid.`;

  return (
    <main className="relative z-10 mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Compact Top Bar */}
      <div className="pixel-panel flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="font-pixel text-[10px] font-bold uppercase text-[#2EC4B6] hover:text-[#F2B705]"
          >
            &lt;- Home
          </Link>
          <button
            type="button"
            onClick={handleCopyDossierLink}
            className="font-pixel text-[10px] uppercase text-[#FAF5E8] underline decoration-dotted underline-offset-4 hover:text-[#F2B705]"
          >
            {copiedLink ? "Link Copied!" : "Copy Share Link"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !sfxOn;
            setSfxEnabled(next);
            if (next) playClick();
          }}
          className={`pixel-btn px-2 py-0.5 font-pixel text-[10px] font-bold uppercase ${
            sfxOn
              ? "bg-[#2EC4B6] text-[#0B0F0E]"
              : "bg-[#0B1411] text-[#9FB3A9]"
          }`}
        >
          SFX: {sfxOn ? "ON" : "OFF"}
        </button>
      </div>

      {/* Case Header + Reactive Pixel Santa */}
      <section className="pixel-panel mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-black pb-3">
          <div>
            <p className="font-pixel text-[10px] uppercase text-[#F2B705]">
              CASE {ransom.id}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-[#FAF5E8] sm:text-2xl">
              {ransom.goal}
            </h1>
          </div>
          <StatusStamp status={ransom.status} size="lg" />
        </div>

        <div className="mt-4">
          <PixelSanta
            mood={santaMood}
            defaultLine={santaStatusLine}
            compact
          />
        </div>

        {/* 3-Tile Arcade Telemetry Strip */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 border-t-2 border-black pt-4 sm:grid-cols-3">
          <div className="pixel-inset p-3">
            <p className="font-pixel text-[9px] uppercase text-[#9FB3A9]">
              Countdown
            </p>
            <p
              className={`tabular-mono mt-1 font-pixel text-2xl font-bold ${
                ransom.status === "LEAKED"
                  ? "text-[#D9383A]"
                  : ransom.status === "CLEARED"
                  ? "text-[#2EC4B6]"
                  : "text-[#F2B705]"
              }`}
            >
              {ransom.status === "LOCKED"
                ? formatCountdown(remainingMs)
                : "00:00"}
            </p>
          </div>

          <div className="pixel-inset p-3">
            <p className="font-pixel text-[9px] uppercase text-[#9FB3A9]">
              Staked SOL
            </p>
            <p className="tabular-mono mt-1 font-pixel text-2xl font-bold text-[#FAF5E8]">
              {ransom.stakeSol} SOL
            </p>
            <p className="mt-0.5 text-[10px] text-[#9FB3A9]">
              {ransom.solana.status}
            </p>
          </div>

          <div className="pixel-inset p-3">
            <p className="font-pixel text-[9px] uppercase text-[#9FB3A9]">
              Beneficiary
            </p>
            <p className="mt-1 text-lg font-bold text-[#FAF5E8]">
              {ransom.friendName}
            </p>
            <p className="tabular-mono text-[10px] text-[#9FB3A9]">
              {ransom.friendPhoneMasked}
            </p>
          </div>
        </div>
      </section>

      {/* Active Pass / Fail Controls */}
      {ransom.status === "LOCKED" && (
        <section className="pixel-card mt-5 p-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
            <div className="sm:col-span-7 sm:border-r-2 sm:border-dashed sm:border-black/25 sm:pr-5">
              <p className="font-pixel text-xs font-bold uppercase text-[#147A70]">
                Pass · Send Photo Proof
              </p>
              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="pixel-btn cursor-pointer bg-[#EFE7D4] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]">
                    {proofFileName ? "Swap Photo" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofFile}
                      className="sr-only"
                    />
                  </label>
                  {proofFileName && (
                    <span className="truncate text-xs text-[#4A5550]">
                      {proofFileName}
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={proofCaption}
                  onChange={(e) => setProofCaption(e.target.value)}
                  placeholder="Optional note (e.g. 20 push-ups done)"
                  className="w-full border-2 border-black bg-white px-3 py-2 text-xs text-[#0B0F0E] outline-none focus:border-[#2EC4B6]"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleSubmitProof(false)}
                    className="pixel-btn bg-[#2EC4B6] px-4 py-2 font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
                  >
                    {busy === "proof" ? "Checking..." : "Send Proof"}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void handleSubmitProof(true)}
                    className="pixel-btn bg-[#F2B705] px-3 py-2 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
                  >
                    Use Sample Proof
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between sm:col-span-5">
              <div>
                <p className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
                  Fail · Skip the Clock
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#4A5550]">
                  Unseal the secret, wire {ransom.stakeSol} SOL to{" "}
                  {ransom.friendName}, and drop the diss tape now.
                </p>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void handleFail()}
                className="pixel-btn mt-4 w-full bg-[#D9383A] px-4 py-2.5 font-pixel text-xs font-bold uppercase text-[#FAF5E8]"
              >
                {busy === "fail" ? "Slashing..." : "Fail Now"}
              </button>
            </div>
          </div>
        </section>
      )}

      {error && (
        <p className="mt-4 border-2 border-black bg-[#D9383A] px-4 py-2 text-xs font-bold text-[#FAF5E8]">
          {error}
        </p>
      )}

      <div className="mt-5 space-y-5">
        {/* Confession Exhibit */}
        <section className="pixel-card p-5">
          <div className="flex items-center justify-between border-b-2 border-black pb-2">
            <h2 className="font-pixel text-sm font-bold uppercase text-[#0B0F0E]">
              Confession Vault
            </h2>
            <span
              className={`border border-black px-2 py-0.5 font-pixel text-[9px] font-bold uppercase ${
                ransom.confessionRedacted
                  ? "bg-[#162621] text-[#F2B705]"
                  : "bg-[#D9383A] text-[#FAF5E8]"
              }`}
            >
              {ransom.confessionRedacted ? "SEALED" : "UNSEALED"}
            </span>
          </div>

          {ransom.confessionRedacted ? (
            <div className="mt-3 border-2 border-dashed border-black bg-[#EFE7D4] p-4">
              <p className="select-none text-sm blur-[5px]">
                This secret stays locked until the clock hits zero or Fail Now
                is pressed.
              </p>
              <p className="mt-1 font-pixel text-[10px] uppercase text-[#4A5550]">
                LOCKED UNTIL ZERO OR FAIL
              </p>
            </div>
          ) : (
            <div className="mt-3 border-2 border-[#D9383A] bg-[#D9383A]/10 p-4">
              <p className="text-base font-bold leading-snug text-[#0B0F0E]">
                &ldquo;{ransom.confession}&rdquo;
              </p>
              {ransom.confessionImageDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ransom.confessionImageDataUrl}
                  alt="Unsealed collateral exhibit"
                  className="mt-3 max-h-56 w-auto border-2 border-black"
                />
              )}
            </div>
          )}
        </section>

        {/* Accepted Photo Proof */}
        {ransom.status === "CLEARED" && ransom.proofImageDataUrl && (
          <section className="pixel-card p-5">
            <p className="font-pixel text-xs font-bold uppercase text-[#147A70]">
              Accepted Photo Proof
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ransom.proofImageDataUrl}
              alt="Submitted proof"
              className="mt-3 max-h-64 w-full border-2 border-black bg-[#EFE7D4] object-contain"
            />
            {ransom.proofCaption && (
              <p className="mt-2 text-xs text-[#4A5550]">
                {ransom.proofCaption}
              </p>
            )}
          </section>
        )}

        {/* Slashed Friend Payout Card */}
        {ransom.status === "LEAKED" && ransom.claimCode && (
          <section className="pixel-card p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2">
              <p className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
                Payout Slashed to {ransom.friendName}
              </p>
              <span className="border-2 border-black bg-[#F2B705] px-2 py-0.5 font-pixel text-[10px] font-bold">
                {ransom.claimCode}
              </span>
            </div>

            <dl className="mt-3 space-y-1.5">
              <div className="flex justify-between gap-4">
                <dt className="text-[#4A5550]">AMOUNT</dt>
                <dd className="tabular-mono font-bold">{ransom.stakeSol} SOL</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#4A5550]">RECIPIENT</dt>
                <dd className="font-semibold">
                  {ransom.friendName} ({ransom.friendPhoneMasked})
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#4A5550]">SOLSCAN</dt>
                <dd>
                  <a
                    href={ransom.solana.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tabular-mono font-bold underline hover:text-[#D9383A]"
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
              className="pixel-btn mt-3 w-full bg-[#EFE7D4] px-3 py-2 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
            >
              {showClaimPreview
                ? "Hide Friend Claim Preview"
                : "Preview Friend Claim Slip"}
            </button>

            {showClaimPreview && (
              <div className="mt-3 border-2 border-dashed border-black bg-[#EFE7D4] p-3">
                <p className="font-pixel text-[10px] font-bold uppercase">
                  CLAIM CODE: {ransom.claimCode}
                </p>
                <p className="mt-1 text-[#4A5550]">
                  {ransom.friendName}, your friend folded on &ldquo;
                  {ransom.goal}&rdquo;. Demo payout of {ransom.stakeSol} SOL is
                  reserved under this claim code.
                </p>
              </div>
            )}
          </section>
        )}

        {/* Shelled AI Isolated Diss Track Cassette + Thermal Receipt */}
        {(ransom.dissTrack || ransom.receipt) && (
          <DissReceipt
            ransomId={ransom.id}
            dissTrack={ransom.dissTrack}
            receipt={ransom.receipt}
            solana={ransom.solana}
          />
        )}

        {/* Mock iMessage Thread */}
        <MockThread
          messages={ransom.thread}
          ownerPhoneMasked={ransom.ownerPhoneMasked}
        />

        {/* Compact Escrow Record + Soundboard Footer */}
        <section className="pixel-panel p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2">
            <span className="font-pixel text-[11px] font-bold uppercase text-[#F2B705]">
              Escrow Record
            </span>
            <a
              href={ransom.solana.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="tabular-mono text-[#2EC4B6] underline underline-offset-4 hover:text-[#F2B705]"
            >
              TX {ransom.solana.txSignature.slice(0, 14)}...
            </a>
          </div>
          <div className="tabular-mono mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-[#9FB3A9]">
            <span>Status: {ransom.solana.status}</span>
            <span>
              Vault: {ransom.solana.escrowPubkey.slice(0, 8)}...
              {ransom.solana.escrowPubkey.slice(-6)}
            </span>
          </div>

          <SoundboardStrip dark />
        </section>
      </div>
    </main>
  );
}
