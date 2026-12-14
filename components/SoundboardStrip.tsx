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

interface SoundboardStripProps {
  variant?: "grid" | "inline";
  dark?: boolean;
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
          <span className="font-pixel text-[10px] font-bold uppercase text-[#F5B841]">
            FORBIDDEN BUTTONS
          </span>
          <span className="font-pixel text-[9px] uppercase text-[#D9383A]">
            DO NOT PRESS
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={playHoHoNo}
            className="pixel-btn bg-[#D9383A] px-2 py-2 font-pixel text-[9px] font-bold uppercase text-[#F7EAD7]"
          >
            HO-HO-NO
          </button>
          <button
            type="button"
            onClick={playShameBell}
            className="pixel-btn bg-[#F2A93B] px-2 py-2 font-pixel text-[9px] font-bold uppercase text-[#130C08]"
          >
            SHAME BELL
          </button>
          <button
            type="button"
            onClick={playAirhorn}
            className="pixel-btn bg-[#261912] px-2 py-2 font-pixel text-[9px] font-bold uppercase text-[#F7EAD7] hover:bg-[#362319]"
          >
            AIRHORN
          </button>
          <button
            type="button"
            onClick={() => {
              toggleHolidayBeat();
            }}
            className={`pixel-btn px-2 py-2 font-pixel text-[9px] font-bold uppercase ${
              beatOn
                ? "bg-[#4CD4A9] text-[#130C08]"
                : "bg-[#100906] text-[#4CD4A9]"
            }`}
          >
            {beatOn ? "STOP BEAT" : "DROP BEAT"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#8C6239]/50 pt-3">
      <span className="font-pixel text-[10px] font-bold uppercase tracking-wider text-[#D9A05B]">
        FORBIDDEN BUTTONS
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={playHoHoNo}
          className="pixel-btn bg-[#D9383A] px-2 py-1 font-pixel text-[9px] font-bold uppercase text-[#F7EAD7]"
        >
          HO-HO-NO
        </button>
        <button
          type="button"
          onClick={playShameBell}
          className="pixel-btn bg-[#F2A93B] px-2 py-1 font-pixel text-[9px] font-bold uppercase text-[#130C08]"
        >
          SHAME BELL
        </button>
        <button
          type="button"
          onClick={playAirhorn}
          className="pixel-btn bg-[#261912] px-2 py-1 font-pixel text-[9px] font-bold uppercase text-[#F7EAD7]"
        >
          AIRHORN
        </button>
        <button
          type="button"
          onClick={() => {
            toggleHolidayBeat();
          }}
          className={`pixel-btn px-2 py-1 font-pixel text-[9px] font-bold uppercase ${
            beatOn
              ? "bg-[#4CD4A9] text-[#130C08]"
              : "bg-[#100906] text-[#4CD4A9]"
          }`}
        >
          {beatOn ? "STOP BEAT" : "DROP BEAT"}
        </button>
      </div>
    </div>
  );
}
