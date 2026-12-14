"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { isSfxEnabled, playClick, setSfxEnabled, subscribeSfx } from "@/lib/sfx";
import type { StoreCounts } from "@/lib/types";

interface StatusBarProps {
  counts: StoreCounts;
}

export function StatusBar({ counts }: StatusBarProps) {
  const sfxOn = useSyncExternalStore(
    subscribeSfx,
    () => isSfxEnabled(),
    () => true
  );

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxEnabled(next);
    if (next) playClick();
  };

  return (
    <div className="pixel-panel flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]">
      <div className="tabular-mono flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 bg-[#2EC4B6]"
            aria-hidden="true"
          />
          <span className="text-[#9FB3A9]">Senders:</span>
          <strong className="text-[#FAF5E8]">{counts.uniqueSenders}</strong>
        </span>
        <span>
          <span className="text-[#9FB3A9]">Visits:</span>{" "}
          <strong className="text-[#FAF5E8]">{counts.visits}</strong>
        </span>
        <Link
          href="/api/health"
          className="text-[#2EC4B6] underline decoration-dotted underline-offset-4 hover:text-[#F2B705]"
        >
          API Health: 200
        </Link>
      </div>

      <button
        type="button"
        onClick={toggleSfx}
        className={`pixel-btn px-2 py-0.5 font-pixel text-[10px] font-bold uppercase ${
          sfxOn
            ? "bg-[#2EC4B6] text-[#0B0F0E]"
            : "bg-[#0B1411] text-[#9FB3A9]"
        }`}
      >
        SFX: {sfxOn ? "ON" : "OFF"}
      </button>
    </div>
  );
}
