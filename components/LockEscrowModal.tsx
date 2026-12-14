"use client";

import { useState } from "react";
import type { SolanaStakeIntent } from "@/lib/types";

interface LockEscrowModalProps {
  intent: SolanaStakeIntent;
  goal: string;
  deadlineMinutes: number;
  friendName: string;
  submitting: boolean;
  error: string | null;
  onConfirmDemo: () => void;
  onClose: () => void;
}

export function LockEscrowModal({
  intent,
  goal,
  deadlineMinutes,
  friendName,
  submitting,
  error,
  onConfirmDemo,
  onClose,
}: LockEscrowModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(intent.payUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-escrow-title"
    >
      <div className="paper-sheet w-full max-w-md p-6 shadow-[6px_6px_0px_#141413]">
        <div className="flex items-start justify-between border-b border-[#141413] pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
              ESCROW SLIP · {intent.intentId}
            </p>
            <h2
              id="lock-escrow-title"
              className="mt-1 font-serif text-2xl font-semibold tracking-tight"
            >
              Lock {intent.amountSol} SOL
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="border border-[#141413] px-2 py-0.5 font-mono text-xs uppercase hover:bg-[#141413] hover:text-[#FAF8F3] disabled:opacity-40"
          >
            Close
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center border border-[#141413] bg-[#FAF8F3] p-4">
          <div
            className="h-[184px] w-[184px]"
            dangerouslySetInnerHTML={{ __html: intent.qrSvg }}
          />
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#57534E]">
            SOLANA PAY · DEVNET DEMO INTENT
          </p>
        </div>

        <dl className="mt-4 space-y-1.5 border-y border-dashed border-[#8A8275] py-3 font-mono text-xs">
          <div className="flex justify-between gap-4">
            <dt className="text-[#57534E]">TARGET</dt>
            <dd className="truncate text-right font-medium">{goal}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#57534E]">CLOCK</dt>
            <dd>{deadlineMinutes}m</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#57534E]">BENEFICIARY</dt>
            <dd>{friendName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#57534E]">VAULT</dt>
            <dd className="truncate">
              {intent.escrowPubkey.slice(0, 8)}...{intent.escrowPubkey.slice(-6)}
            </dd>
          </div>
        </dl>

        {error && (
          <p className="mt-3 border border-[#B81D13] bg-[#B81D13]/5 px-3 py-2 font-mono text-xs text-[#B81D13]">
            {error}
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirmDemo}
            disabled={submitting}
            className="w-full border border-[#141413] bg-[#B81D13] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] transition-colors hover:bg-[#99170F] disabled:opacity-50"
          >
            {submitting ? "Locking Escrow..." : "Simulate Lock (Demo)"}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full border border-[#141413] bg-transparent px-4 py-2 font-mono text-xs uppercase tracking-[0.1em] hover:bg-[#141413] hover:text-[#FAF8F3]"
          >
            {copied ? "Solana Pay URI Copied" : "Copy Solana Pay URI"}
          </button>
        </div>
      </div>
    </div>
  );
}
