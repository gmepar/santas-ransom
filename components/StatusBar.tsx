"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  isCozyMusicPlaying,
  isSfxEnabled,
  playClick,
  setSfxEnabled,
  subscribeMusic,
  subscribeSfx,
  toggleCozyMusic,
} from "@/lib/sfx";
import type { StoreCounts } from "@/lib/types";
import { BrandLogo } from "./BrandLogo";
import { FairyLights } from "./FairyLights";

interface StatusBarProps {
  counts: StoreCounts;
  smsHref?: string;
  compactBackHref?: string;
}

export function StatusBar({
  counts,
  smsHref,
  compactBackHref,
}: StatusBarProps) {
  const sfxOn = useSyncExternalStore(
    subscribeSfx,
    () => isSfxEnabled(),
    () => true
  );

  const musicOn = useSyncExternalStore(
    subscribeMusic,
    () => isCozyMusicPlaying(),
    () => false
  );

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxEnabled(next);
    if (next) playClick();
  };

  return (
    <header className="noir-card overflow-hidden">
      <FairyLights />

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <BrandLogo compact={Boolean(compactBackHref)} />
          {compactBackHref && (
            <Link
              href={compactBackHref}
              className="pixel-btn bg-[#261912] px-2.5 py-1 font-pixel text-[10px] font-bold uppercase text-[#F5B841] hover:bg-[#342319]"
            >
              &lt;- Back to HQ
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="tabular-mono hidden items-center gap-3 border-2 border-[#5A3C22] bg-[#100906] px-3 py-1.5 text-[11px] sm:flex">
            <span>
              <span className="text-[#B8A38C]">Senders </span>
              <strong className="text-[#F7EAD7]">{counts.uniqueSenders}</strong>
            </span>
            <span className="text-[#5A3C22]">|</span>
            <span>
              <span className="text-[#B8A38C]">Visits </span>
              <strong className="text-[#F7EAD7]">{counts.visits}</strong>
            </span>
            <span className="text-[#5A3C22]">|</span>
            <Link
              href="/api/health"
              className="inline-flex items-center gap-1.5 text-[#4CD4A9] underline decoration-dotted underline-offset-4 hover:text-[#F5B841]"
            >
              <span className="inline-block h-1.5 w-1.5 bg-[#4CD4A9]" />
              Health 200
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              toggleCozyMusic();
            }}
            title={
              musicOn
                ? "Pause cozy holiday music"
                : "Turn on festive vibe"
            }
            className={`pixel-btn px-2.5 py-1.5 font-pixel text-[10px] font-bold uppercase ${
              musicOn
                ? "bg-[#F5B841] text-[#130C08]"
                : "bg-[#261912] text-[#F5B841] hover:bg-[#342319]"
            }`}
          >
            MUSIC: {musicOn ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={toggleSfx}
            className={`pixel-btn px-2.5 py-1.5 font-pixel text-[10px] font-bold uppercase ${
              sfxOn
                ? "bg-[#4CD4A9] text-[#130C08]"
                : "bg-[#100906] text-[#B8A38C]"
            }`}
          >
            SFX: {sfxOn ? "ON" : "OFF"}
          </button>

          {smsHref && (
            <a
              href={smsHref}
              className="pixel-btn bg-[#D9383A] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase tracking-wide text-[#F7EAD7] hover:bg-[#E8484A]"
            >
              START ON iMESSAGE
            </a>
          )}
        </div>
      </div>

      {/* Mobile compact telemetry strip */}
      <div className="tabular-mono flex flex-wrap items-center justify-between gap-2 border-t border-[#5A3C22] bg-[#100906] px-4 py-1.5 text-[11px] sm:hidden">
        <span>
          <span className="text-[#B8A38C]">Senders </span>
          <strong>{counts.uniqueSenders}</strong>
        </span>
        <span>
          <span className="text-[#B8A38C]">Visits </span>
          <strong>{counts.visits}</strong>
        </span>
        <Link
          href="/api/health"
          className="text-[#4CD4A9] underline underline-offset-2"
        >
          Health 200
        </Link>
      </div>
    </header>
  );
}
