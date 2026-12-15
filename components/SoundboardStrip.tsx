"use client";

import { useSyncExternalStore } from "react";
import {
  isHolidayBeatPlaying,
  playAirhorn,
  playHoHoNo,
  playShameBell,
  subscribeBeat,
  toggleHolidayBeat,
} from "@/lib/sfx";
import { IconCassette } from "./PixelIcons";

interface SoundboardStripProps {
  variant?: "grid" | "inline";
}

export function SoundboardStrip({ variant = "inline" }: SoundboardStripProps) {
  const beatOn = useSyncExternalStore(
    subscribeBeat,
    () => isHolidayBeatPlaying(),
    () => false
  );

  if (variant === "grid") {
    return (
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#fbbf24]">
            <IconCassette size={16} />
            FORBIDDEN FX
          </span>
          <span className="font-mono text-[12px] font-bold uppercase text-[#f43f5e]">
            DO NOT PRESS
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={playHoHoNo}
            className="pixel-btn bg-[#e11d48] px-2.5 py-2.5 font-mono text-[12px] font-bold uppercase text-[#f8fafc]"
          >
            HO-HO-NO
          </button>
          <button
            type="button"
            onClick={playShameBell}
            className="pixel-btn bg-[#fbbf24] px-2.5 py-2.5 font-mono text-[12px] font-bold uppercase text-[#040710]"
          >
            SHAME BELL
          </button>
          <button
            type="button"
            onClick={playAirhorn}
            className="pixel-btn bg-[#192340] px-2.5 py-2.5 font-mono text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#233158]"
          >
            AIRHORN
          </button>
          <button
            type="button"
            onClick={() => {
              toggleHolidayBeat();
            }}
            className={`pixel-btn px-2.5 py-2.5 font-mono text-[12px] font-bold uppercase ${
              beatOn
                ? "bg-[#34d399] text-[#040710]"
                : "bg-[#070b17] text-[#34d399]"
            }`}
          >
            {beatOn ? "STOP BEAT" : "DROP BEAT"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#3b4d82] pt-3.5">
      <span className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#fbbf24]">
        <IconCassette size={16} />
        FORBIDDEN FX
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={playHoHoNo}
          className="pixel-btn bg-[#e11d48] px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase text-[#f8fafc]"
        >
          HO-HO-NO
        </button>
        <button
          type="button"
          onClick={playShameBell}
          className="pixel-btn bg-[#fbbf24] px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase text-[#040710]"
        >
          SHAME BELL
        </button>
        <button
          type="button"
          onClick={playAirhorn}
          className="pixel-btn bg-[#192340] px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase text-[#f8fafc]"
        >
          AIRHORN
        </button>
        <button
          type="button"
          onClick={() => {
            toggleHolidayBeat();
          }}
          className={`pixel-btn px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase ${
            beatOn
              ? "bg-[#34d399] text-[#040710]"
              : "bg-[#070b17] text-[#34d399]"
          }`}
        >
          {beatOn ? "STOP BEAT" : "DROP BEAT"}
        </button>
      </div>
    </div>
  );
}
