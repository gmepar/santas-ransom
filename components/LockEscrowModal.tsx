"use client";

import { useState } from "react";
import { playClick } from "@/lib/sfx";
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
      playClick();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-escrow-title"
    >
      <div className="pixel-card w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between border-b-[3px] border-black bg-[#162621] px-5 py-3.5 text-[#FAF5E8]">
          <div>
            <p className="font-pixel text-[10px] uppercase tracking-wider text-[#F2B705]">
              ESCROW VAULT · DEVNET DEMO
            </p>
            <h2
              id="lock-escrow-title"
              className="tabular-mono mt-0.5 font-pixel text-xl font-bold"
            >
              LOCK {intent.amountSol} SOL
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="pixel-btn bg-[#0B1411] px-2.5 py-1 font-pixel text-[10px] uppercase text-[#FAF5E8]"
          >
            X
          </button>
        </div>

        <div className="p-5">
          <div className="flex flex-col items-center border-2 border-black bg-white p-4 shadow-[3px_3px_0_#000]">
            <div
              className="h-[184px] w-[184px]"
              dangerouslySetInnerHTML={{ __html: intent.qrSvg }}
            />
            <p className="mt-2 font-pixel text-[10px] uppercase text-[#4A5550]">
              SOLANA PAY QR · SCAN OR SIMULATE
            </p>
          </div>

          <dl className="mt-4 space-y-1.5 border-y-2 border-dashed border-black/30 py-3 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[10px] uppercase text-[#4A5550]">
                Goal
              </dt>
              <dd className="truncate text-right font-semibold">{goal}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[10px] uppercase text-[#4A5550]">
                Timer
              </dt>
              <dd className="tabular-mono font-semibold">
                {deadlineMinutes} min
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[10px] uppercase text-[#4A5550]">
                Friend
              </dt>
              <dd className="font-semibold">{friendName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[10px] uppercase text-[#4A5550]">
                Vault
              </dt>
              <dd className="tabular-mono text-[11px] text-[#4A5550]">
                {intent.escrowPubkey.slice(0, 8)}...
                {intent.escrowPubkey.slice(-6)}
              </dd>
            </div>
          </dl>

          {error && (
            <p className="mt-3 border-2 border-black bg-[#D9383A]/15 px-3 py-2 text-xs font-bold text-[#D9383A]">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={onConfirmDemo}
              disabled={submitting}
              className="pixel-btn w-full bg-[#D9383A] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#FAF5E8]"
            >
              {submitting ? "Locking Vault..." : "Simulate Lock (Demo)"}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="pixel-btn w-full bg-[#EFE7D4] px-4 py-2 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
            >
              {copied ? "Solana Pay Link Copied" : "Copy Solana Pay URI"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
