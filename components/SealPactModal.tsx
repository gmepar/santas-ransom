"use client";

import { useState } from "react";
import { playClick } from "@/lib/sfx";
import type { PublicRansomCase } from "@/lib/types";
import { IconPadlock, IconSpark } from "./PixelIcons";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seal-pact-title"
    >
      <div className="noir-card w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-[#26355e] bg-[#192340] px-5 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[12px] font-bold uppercase text-[#38bdf8]">
              <IconSpark size={14} />
              PACT SEALED · {ransom.heatLevel} HEAT
            </p>
            <h2
              id="seal-pact-title"
              className="mt-1 font-pixel text-[20px] font-bold text-[#f8fafc]"
            >
              CASE {ransom.id} LOCKED
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#070b17] px-3 py-1.5 font-pixel text-[12px] uppercase text-[#f8fafc]"
          >
            X
          </button>
        </div>

        <div className="p-5">
          <div className="noir-parchment p-4">
            <p className="font-mono text-[12px] font-bold uppercase text-[#e11d48]">
              OPTIONAL LIVE WITNESS CODE
            </p>
            <p className="mt-1.5 font-pixel text-[20px] font-bold text-[#0f172a]">
              {ransom.witnessCode}
            </p>
            <p className="mt-2 font-mono text-[13px] leading-[1.5] text-[#334155]">
              Want Santa to text <strong>{ransom.friendName}</strong> directly
              on iMessage if you flake? Have them text <strong>START</strong>{" "}
              then <strong>{ransom.witnessCode}</strong> to{" "}
              <span className="tabular-mono font-bold text-[#0f172a]">
                {linqNumber}
              </span>
              . Otherwise Solo Mode exposes it right in your own dossier.
            </p>
          </div>

          <dl className="mt-4 space-y-2 border-y-2 border-dashed border-[#3b4d82] py-3 font-mono text-[13px]">
            <div className="flex justify-between gap-4">
              <dt className="font-bold uppercase text-[#cbd5e1]">Promise</dt>
              <dd className="truncate text-right font-semibold text-[#f8fafc]">
                {ransom.goal}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold uppercase text-[#cbd5e1]">Timer</dt>
              <dd className="tabular-mono font-semibold text-[#fbbf24]">
                {ransom.deadlineMinutes} min
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold uppercase text-[#cbd5e1]">Witness</dt>
              <dd className="font-semibold text-[#f8fafc]">
                {ransom.friendName}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onOpenDossier}
              className="pixel-btn inline-flex w-full items-center justify-center gap-2 bg-[#e11d48] px-4 py-3 font-pixel text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#f43f5e]"
            >
              <IconPadlock size={16} />
              OPEN LIVE DOSSIER {ransom.id} -&gt;
            </button>

            <button
              type="button"
              onClick={handleCopyInvite}
              className="pixel-btn w-full bg-[#192340] px-4 py-2.5 font-mono text-[13px] font-bold uppercase text-[#fbbf24] hover:bg-[#233158]"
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
