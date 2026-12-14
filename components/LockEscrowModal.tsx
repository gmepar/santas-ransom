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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070402]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-escrow-title"
    >
      <div className="noir-card w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#8C6239] bg-[#261912] px-5 py-3.5">
          <div>
            <p className="font-pixel text-[10px] uppercase tracking-wider text-[#F5B841]">
              ESCROW VAULT · DEVNET DEMO
            </p>
            <h2
              id="lock-escrow-title"
              className="tabular-mono mt-0.5 font-pixel text-xl font-bold text-[#F7EAD7]"
            >
              LOCK {intent.amountSol} SOL
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="pixel-btn bg-[#100906] px-2.5 py-1 font-pixel text-[10px] uppercase text-[#F7EAD7]"
          >
            X
          </button>
        </div>

        <div className="p-5">
          <div className="noir-parchment flex flex-col items-center p-4">
            <div
              className="h-[184px] w-[184px]"
              dangerouslySetInnerHTML={{ __html: intent.qrSvg }}
            />
            <p className="mt-2 font-pixel text-[9px] uppercase text-[#6B503B]">
              SOLANA PAY QR · SCAN OR SIMULATE
            </p>
          </div>

          <dl className="mt-4 space-y-1.5 border-y border-dashed border-[#8C6239]/60 py-3 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Goal
              </dt>
              <dd className="truncate text-right font-semibold text-[#F7EAD7]">
                {goal}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Timer
              </dt>
              <dd className="tabular-mono font-semibold text-[#F5B841]">
                {deadlineMinutes} min
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Beneficiary
              </dt>
              <dd className="font-semibold text-[#F7EAD7]">{friendName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Vault
              </dt>
              <dd className="tabular-mono text-[11px] text-[#B8A38C]">
                {intent.escrowPubkey.slice(0, 8)}...
                {intent.escrowPubkey.slice(-6)}
              </dd>
            </div>
          </dl>

          {error && (
            <p className="mt-3 border-2 border-[#D9383A] bg-[#D9383A]/15 px-3 py-2 text-xs font-bold text-[#F7EAD7]">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={onConfirmDemo}
              disabled={submitting}
              className="pixel-btn w-full bg-[#D9383A] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#F7EAD7] hover:bg-[#E8484A]"
            >
              {submitting ? "Sealing Vault..." : "SIMULATE LOCK (DEMO)"}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="pixel-btn w-full bg-[#261912] px-4 py-2 font-pixel text-[10px] font-bold uppercase text-[#F5B841] hover:bg-[#38251B]"
            >
              {copied ? "Solana Pay Link Copied" : "Copy Solana Pay URI"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
