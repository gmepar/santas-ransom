"use client";

import { useState } from "react";
import { playClick } from "@/lib/sfx";
import type { PublicRansomCase } from "@/lib/types";

interface SealPactModalProps {
  ransom: PublicRansomCase;
  linqNumber: string;
  onOpenDossier: () => void;
  onClose: () => void;
}

export function SealPactModal({
  ransom,
  linqNumber,
  onOpenDossier,
  onClose,
}: SealPactModalProps) {
  const [copied, setCopied] = useState(false);

  const inviteMessage = `I just sealed a Santa's Ransom pact ("${ransom.goal}", ${ransom.deadlineMinutes}m). Text START then "${ransom.witnessCode}" to ${linqNumber} to become my live witness. If I flake, Santa sends you my confession and a diss track.`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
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
      aria-labelledby="seal-pact-title"
    >
      <div className="noir-card w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#8C6239] bg-[#261912] px-5 py-3.5">
          <div>
            <p className="font-pixel text-[10px] uppercase tracking-wider text-[#F5B841]">
              PACT SEALED · {ransom.heatLevel} HEAT
            </p>
            <h2
              id="seal-pact-title"
              className="mt-0.5 font-pixel text-xl font-bold text-[#F7EAD7]"
            >
              CASE {ransom.id} LOCKED
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#100906] px-2.5 py-1 font-pixel text-[10px] uppercase text-[#F7EAD7]"
          >
            X
          </button>
        </div>

        <div className="p-5">
          <div className="noir-parchment p-4">
            <p className="font-pixel text-[10px] font-bold uppercase text-[#D9383A]">
              OPTIONAL LIVE WITNESS CODE
            </p>
            <p className="mt-1.5 font-pixel text-lg font-bold tracking-wider text-[#1A100A]">
              {ransom.witnessCode}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#523B29]">
              Want Santa to text <strong>{ransom.friendName}</strong> directly
              on iMessage if you flake? Have them text <strong>START</strong>{" "}
              then <strong>{ransom.witnessCode}</strong> to{" "}
              <span className="tabular-mono font-bold">{linqNumber}</span>.
              Otherwise Solo Mode exposes it right in your own dossier.
            </p>
          </div>

          <dl className="mt-4 space-y-1.5 border-y border-dashed border-[#8C6239]/60 py-3 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Promise
              </dt>
              <dd className="truncate text-right font-semibold text-[#F7EAD7]">
                {ransom.goal}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Timer
              </dt>
              <dd className="tabular-mono font-semibold text-[#F5B841]">
                {ransom.deadlineMinutes} min
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-pixel text-[9px] uppercase text-[#B8A38C]">
                Witness
              </dt>
              <dd className="font-semibold text-[#F7EAD7]">
                {ransom.friendName}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenDossier}
              className="pixel-btn w-full bg-[#D9383A] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#F7EAD7] hover:bg-[#E8484A]"
            >
              OPEN LIVE DOSSIER {ransom.id} -&gt;
            </button>

            <button
              type="button"
              onClick={handleCopyInvite}
              className="pixel-btn w-full bg-[#261912] px-4 py-2 font-pixel text-[10px] font-bold uppercase text-[#F5B841] hover:bg-[#38251B]"
            >
              {copied
                ? "Witness Invite Copied"
                : `Copy Witness Invite (${ransom.witnessCode})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
