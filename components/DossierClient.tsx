"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loadClientRansom, saveClientRansom } from "@/lib/clientCache";
import type { PublicRansomCase } from "@/lib/types";
import { DissReceipt } from "./DissReceipt";
import { MockThread } from "./MockThread";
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
  const safeGoal = goal
    .replace(/[<>&"']/g, "")
    .slice(0, 38);
  const stamp = new Date().toISOString().slice(0, 19) + "Z";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="280" viewBox="0 0 520 280">
    <rect width="520" height="280" fill="#FAF8F3" stroke="#141413" stroke-width="4"/>
    <rect x="18" y="18" width="484" height="244" fill="none" stroke="#141413" stroke-dasharray="6 4" stroke-width="1.5"/>
    <text x="36" y="62" font-family="monospace" font-size="14" fill="#57534E">SAMPLE PHOTO PROOF EXHIBIT · ${ransomId}</text>
    <text x="36" y="114" font-family="Georgia, serif" font-size="26" font-weight="bold" fill="#141413">${safeGoal}</text>
    <text x="36" y="154" font-family="monospace" font-size="14" fill="#141413">CAPTURED: ${stamp}</text>
    <text x="36" y="182" font-family="monospace" font-size="13" fill="#57534E">STATUS: SUBMITTED BEFORE DEADLINE</text>
    <rect x="330" y="190" width="146" height="44" fill="none" stroke="#14532D" stroke-width="3"/>
    <text x="403" y="218" text-anchor="middle" font-family="monospace" font-size="18" font-weight="bold" fill="#14532D">EVIDENCE OK</text>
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
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#141413] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <Link
              href="/"
              className="uppercase tracking-[0.14em] text-[#57534E] underline underline-offset-4 hover:text-[#141413]"
            >
              &lt;- Back to Ledger
            </Link>
            <span className="text-[#C8C1B4]">|</span>
            <button
              type="button"
              onClick={handleCopyDossierLink}
              className="uppercase tracking-[0.12em] text-[#141413] underline underline-offset-4 hover:text-[#B81D13]"
            >
              {copiedLink ? "Link Copied" : "Copy Public URL"}
            </button>
          </div>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#57534E]">
            CASE DOSSIER · {ransom.id} · ESCROW {ransom.solana.mode.toUpperCase()}
          </p>
          <h1 className="mt-0.5 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {ransom.goal}
          </h1>
        </div>
        <StatusStamp status={ransom.status} size="lg" />
      </header>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="paper-sheet p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
            CLOCK REMAINING
          </p>
          <p
            className={`tabular-mono mt-1 font-mono text-3xl font-bold tracking-wider ${
              ransom.status === "LEAKED"
                ? "text-[#B81D13]"
                : ransom.status === "CLEARED"
                ? "text-[#14532D]"
                : "text-[#141413]"
            }`}
          >
            {ransom.status === "LOCKED" ? formatCountdown(remainingMs) : "00:00"}
          </p>
        </div>

        <div className="paper-sheet p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
            STAKED ESCROW
          </p>
          <p className="tabular-mono mt-1 font-mono text-3xl font-bold">
            {ransom.stakeSol} SOL
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-[#57534E]">
            {ransom.solana.status} · {ransom.solana.recipientLabel}
          </p>
        </div>

        <div className="paper-sheet p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
            BENEFICIARY ON FAIL
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold">
            {ransom.friendName}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-[#57534E]">
            {ransom.friendPhoneMasked}
          </p>
        </div>
      </section>

      {ransom.status === "LOCKED" && (
        <section className="mt-6 grid grid-cols-1 gap-4 border-2 border-[#141413] bg-[#FAF8F3] p-5 md:grid-cols-12">
          <div className="md:col-span-7 md:border-r md:border-dashed md:border-[#8A8275] md:pr-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14532D]">
              PASS FLOW · SUBMIT PHOTO PROOF
            </p>
            <div className="mt-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer border border-[#141413] bg-[#F3EFE6] px-3 py-1.5 font-mono text-xs uppercase hover:bg-[#141413] hover:text-[#FAF8F3]">
                  {proofFileName ? "Change Photo" : "Upload Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProofFile}
                    className="sr-only"
                  />
                </label>
                {proofFileName && (
                  <span className="truncate font-mono text-xs text-[#57534E]">
                    {proofFileName}
                  </span>
                )}
              </div>

              <input
                type="text"
                value={proofCaption}
                onChange={(e) => setProofCaption(e.target.value)}
                placeholder="Optional note (e.g. 20 push-ups done, timestamped)"
                className="w-full border border-[#141413] bg-[#FAF8F3] px-3 py-2 font-mono text-xs outline-none focus:border-[#14532D]"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleSubmitProof(false)}
                  className="border border-[#141413] bg-[#14532D] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] hover:bg-[#0F3F22] disabled:opacity-50"
                >
                  {busy === "proof" ? "Checking Proof..." : "Send Proof"}
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleSubmitProof(true)}
                  className="border border-[#141413] bg-[#F3EFE6] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.1em] hover:bg-[#141413] hover:text-[#FAF8F3] disabled:opacity-50"
                >
                  Use Sample Proof
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between md:col-span-5">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B81D13]">
                FAIL FLOW · TRIGGER EXPIRATION
              </p>
              <p className="mt-2 font-mono text-xs leading-relaxed text-[#57534E]">
                Skip the clock. Unseal confession, slash {ransom.stakeSol} SOL
                to {ransom.friendName}, drop diss track.
              </p>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleFail()}
              className="mt-4 w-full border border-[#141413] bg-[#B81D13] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F3] hover:bg-[#99170F] disabled:opacity-50"
            >
              {busy === "fail" ? "Slashing Escrow..." : "Fail Now"}
            </button>
          </div>
        </section>
      )}

      {error && (
        <p className="mt-4 border border-[#B81D13] bg-[#B81D13]/5 p-3 font-mono text-xs text-[#B81D13]">
          {error}
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <section className="paper-sheet p-5">
            <div className="flex items-center justify-between border-b border-[#141413] pb-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
                CONFESSION EXHIBIT
              </p>
              <span className="font-mono text-[11px] uppercase text-[#57534E]">
                {ransom.confessionRedacted ? "REDACTED" : "UNSEALED"}
              </span>
            </div>

            {ransom.confessionRedacted ? (
              <div className="mt-4 space-y-2 border border-dashed border-[#8A8275] bg-[#F3EFE6] p-4">
                <p className="select-none font-mono text-sm blur-[5px]">
                  This confession stays sealed until the clock hits zero or Fail
                  Now is pressed.
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#57534E]">
                  [SEALED UNTIL ZERO OR FAIL]
                </p>
              </div>
            ) : (
              <div className="mt-4 border border-[#B81D13] bg-[#B81D13]/[0.05] p-4">
                <p className="font-serif text-xl font-medium leading-snug text-[#141413]">
                  &ldquo;{ransom.confession}&rdquo;
                </p>
                {ransom.confessionImageDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ransom.confessionImageDataUrl}
                    alt="Unsealed collateral exhibit"
                    className="mt-3 max-h-56 w-auto border border-[#141413]"
                  />
                )}
              </div>
            )}
          </section>

          {ransom.status === "CLEARED" && ransom.proofImageDataUrl && (
            <section className="paper-sheet border-[#14532D] p-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14532D]">
                ACCEPTED PHOTO PROOF
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ransom.proofImageDataUrl}
                alt="Submitted proof"
                className="mt-3 max-h-64 w-full border border-[#141413] object-contain bg-[#F3EFE6]"
              />
              {ransom.proofCaption && (
                <p className="mt-2 font-mono text-xs text-[#57534E]">
                  {ransom.proofCaption}
                </p>
              )}
            </section>
          )}

          {ransom.status === "LEAKED" && ransom.claimCode && (
            <section className="paper-sheet border-[#B81D13] p-5 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-[#141413] pb-2">
                <p className="font-semibold uppercase tracking-[0.14em] text-[#B81D13]">
                  SOLANA PAYOUT · SLASHED TO {ransom.friendName.toUpperCase()}
                </p>
                <span className="font-bold">{ransom.claimCode}</span>
              </div>
              <dl className="mt-3 space-y-1.5">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#57534E]">AMOUNT</dt>
                  <dd className="font-bold">{ransom.stakeSol} SOL</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#57534E]">RECIPIENT</dt>
                  <dd>
                    {ransom.friendName} ({ransom.friendPhoneMasked})
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#57534E]">TX HASH</dt>
                  <dd>
                    <a
                      href={ransom.solana.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-[#B81D13]"
                    >
                      {ransom.solana.txSignature.slice(0, 16)}...
                    </a>
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => setShowClaimPreview((v) => !v)}
                className="mt-3 w-full border border-[#141413] bg-[#F3EFE6] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] hover:bg-[#141413] hover:text-[#FAF8F3]"
              >
                {showClaimPreview
                  ? "Hide Friend Claim Slip"
                  : "Preview Friend Claim Slip"}
              </button>

              {showClaimPreview && (
                <div className="mt-3 border border-dashed border-[#141413] bg-[#F3EFE6] p-3">
                  <p className="font-bold uppercase text-[#141413]">
                    CLAIM SLIP · {ransom.claimCode}
                  </p>
                  <p className="mt-1 text-[#57534E]">
                    {ransom.friendName}, your friend folded on &ldquo;
                    {ransom.goal}&rdquo;. Devnet mock payout of{" "}
                    {ransom.stakeSol} SOL is reserved under this claim code.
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

        <div className="space-y-6 lg:col-span-6">
          <MockThread
            messages={ransom.thread}
            ownerPhoneMasked={ransom.ownerPhoneMasked}
          />

          <section className="paper-sheet p-5 font-mono text-xs">
            <p className="border-b border-[#141413] pb-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
              ESCROW LEDGER RECORD
            </p>
            <dl className="mt-3 space-y-1.5">
              <div className="flex justify-between gap-4">
                <dt className="text-[#57534E]">INTENT</dt>
                <dd>{ransom.solana.intentId}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#57534E]">STATUS</dt>
                <dd className="font-semibold">{ransom.solana.status}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#57534E]">VAULT</dt>
                <dd>
                  {ransom.solana.escrowPubkey.slice(0, 10)}...
                  {ransom.solana.escrowPubkey.slice(-6)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#57534E]">SIGNATURE</dt>
                <dd>
                  <a
                    href={ransom.solana.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-4 hover:text-[#B81D13]"
                  >
                    {ransom.solana.txSignature.slice(0, 16)}...
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
