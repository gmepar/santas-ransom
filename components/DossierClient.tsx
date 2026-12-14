"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicRansomCase } from "@/lib/types";
import { MockThread } from "./MockThread";
import { StatusStamp } from "./StatusStamp";

interface DossierClientProps {
  initialRansom: PublicRansomCase;
}

function formatCountdown(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function DossierClient({ initialRansom }: DossierClientProps) {
  const [ransom, setRansom] = useState<PublicRansomCase>(initialRansom);
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (initialRansom.status !== "LOCKED") return 0;
    return Math.max(0, Date.parse(initialRansom.expiresAt) - Date.now());
  });
  const [busy, setBusy] = useState<"proof" | "fail" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoFailedRef = useRef(false);

  const triggerFail = async () => {
    if (busy || ransom.status !== "LOCKED") return;
    setBusy("fail");
    setError(null);
    try {
      const res = await fetch(`/api/ransoms/${ransom.id}/fail`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok: boolean;
        ransom?: PublicRansomCase;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ransom) {
        setError(data.error || "Could not execute fail transition.");
        return;
      }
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
        void triggerFail();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ransom.status, ransom.expiresAt, ransom.id]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#141413] pb-4">
        <div>
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-[0.14em] text-[#57534E] underline underline-offset-4 hover:text-[#141413]"
          >
            &lt;- Back to Ledger
          </Link>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#57534E]">
            CASE DOSSIER · {ransom.id} · ESCROW {ransom.solana.mode.toUpperCase()}
          </p>
          <h1 className="mt-0.5 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {ransom.goal}
          </h1>
        </div>
        <StatusStamp status={ransom.status} size="lg" />
      </div>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="paper-sheet p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
            CLOCK REMAINING
          </p>
          <p
            className={`mt-1 font-mono text-3xl font-bold tracking-wider ${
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
          <p className="mt-1 font-mono text-3xl font-bold">
            {ransom.stakeSol} SOL
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-[#57534E]">
            STATUS: {ransom.solana.status}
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

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <section className="paper-sheet p-5">
            <div className="flex items-center justify-between border-b border-[#141413] pb-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]">
                SEALED CONFESSION EXHIBIT
              </p>
              <span className="font-mono text-[11px] uppercase text-[#57534E]">
                {ransom.confessionRedacted ? "REDACTED" : "UNSEALED"}
              </span>
            </div>

            {ransom.confessionRedacted ? (
              <div className="mt-4 space-y-2 border border-dashed border-[#8A8275] bg-[#F3EFE6] p-4">
                <p className="select-none font-mono text-sm blur-[5px]">
                  This confession stays sealed until the deadline hits zero or
                  you press Fail Now.
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#57534E]">
                  [SEALED UNTIL ZERO OR FAIL]
                </p>
              </div>
            ) : (
              <div className="mt-4 border border-[#B81D13] bg-[#B81D13]/[0.05] p-4">
                <p className="font-serif text-lg font-medium leading-snug text-[#141413]">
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

          {error && (
            <p className="border border-[#B81D13] bg-[#B81D13]/5 p-3 font-mono text-xs text-[#B81D13]">
              {error}
            </p>
          )}
        </div>

        <div className="space-y-6 lg:col-span-6">
          <MockThread
            messages={ransom.thread}
            ownerPhoneMasked={ransom.ownerPhoneMasked}
          />
        </div>
      </div>
    </main>
  );
}
