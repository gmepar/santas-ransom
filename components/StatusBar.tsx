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
import { IconMessage, IconMusic, IconSpeaker } from "./PixelIcons";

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
              className="pixel-btn bg-[#192340] px-3 py-1.5 font-mono text-[13px] font-bold uppercase text-[#38bdf8] hover:bg-[#233158]"
            >
              &lt;- Back to HQ
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="tabular-mono noir-inset hidden items-center gap-3 px-3 py-1.5 text-[13px] sm:flex">
            <span>
              <span className="text-[#cbd5e1]">Senders </span>
              <strong className="text-[#f8fafc]">{counts.uniqueSenders}</strong>
            </span>
            <span className="text-[#3b4d82]">|</span>
            <span>
              <span className="text-[#cbd5e1]">Visits </span>
              <strong className="text-[#f8fafc]">{counts.visits}</strong>
            </span>
            <span className="text-[#3b4d82]">|</span>
            <Link
              href="/api/health"
              className="inline-flex items-center gap-1.5 font-semibold text-[#34d399] underline decoration-dotted underline-offset-4 hover:text-[#38bdf8]"
            >
              <span className="inline-block h-2 w-2 bg-[#34d399]" />
              Health 200
            </Link>
          </div>

          <button
            type="button"
            onClick={() => {
              toggleCozyMusic();
            }}
            title={
              musicOn ? "Pause holiday noir music" : "Turn on festive music"
            }
            className={`pixel-btn inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[12px] font-bold uppercase ${
              musicOn
                ? "bg-[#fbbf24] text-[#040710]"
                : "bg-[#192340] text-[#fbbf24] hover:bg-[#233158]"
            }`}
          >
            <IconMusic size={14} />
            MUSIC: {musicOn ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={toggleSfx}
            className={`pixel-btn inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[12px] font-bold uppercase ${
              sfxOn
                ? "bg-[#34d399] text-[#040710]"
                : "bg-[#070b17] text-[#cbd5e1]"
            }`}
          >
            <IconSpeaker size={14} />
            SFX: {sfxOn ? "ON" : "OFF"}
          </button>

          {smsHref && (
            <a
              href={smsHref}
              className="pixel-btn inline-flex items-center gap-2 bg-[#e11d48] px-3.5 py-1.5 font-pixel text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#f43f5e]"
            >
              <IconMessage size={16} />
              START ON iMESSAGE
            </a>
          )}
        </div>
      </div>

      {/* Mobile compact telemetry strip */}
      <div className="tabular-mono flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#060914] bg-[#070b17] px-4 py-2 text-[13px] sm:hidden">
        <span>
          <span className="text-[#cbd5e1]">Senders </span>
          <strong className="text-[#f8fafc]">{counts.uniqueSenders}</strong>
        </span>
        <span>
          <span className="text-[#cbd5e1]">Visits </span>
          <strong className="text-[#f8fafc]">{counts.visits}</strong>
        </span>
        <Link
          href="/api/health"
          className="font-semibold text-[#34d399] underline underline-offset-2"
        >
          Health 200
        </Link>
      </div>
    </header>
  );
}
