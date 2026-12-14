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
  dark?: boolean;
}

export function SoundboardStrip({ dark = false }: SoundboardStripProps) {
  const beatOn = useSyncExternalStore(
    subscribeBeat,
    () => isHolidayBeatPlaying(),
    () => false
  );

  const labelTone = dark ? "text-[#9FB3A9]" : "text-[#4A5550]";
  const borderTone = dark ? "border-black" : "border-black/25";

  return (
    <div
      className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed ${borderTone} pt-3`}
    >
      <span
        className={`font-pixel text-[10px] font-bold uppercase tracking-wider ${labelTone}`}
      >
        Soundboard
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={playHoHoNo}
          className="pixel-btn bg-[#D9383A] px-2 py-1 font-pixel text-[9px] font-bold uppercase text-[#FAF5E8]"
        >
          HO-HO-NO
        </button>
        <button
          type="button"
          onClick={playShameBell}
          className="pixel-btn bg-[#F2B705] px-2 py-1 font-pixel text-[9px] font-bold uppercase text-[#0B0F0E]"
        >
          SHAME BELL
        </button>
        <button
          type="button"
          onClick={playAirhorn}
          className="pixel-btn bg-[#162621] px-2 py-1 font-pixel text-[9px] font-bold uppercase text-[#FAF5E8]"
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
              ? "bg-[#2EC4B6] text-[#0B0F0E]"
              : "bg-[#0B1411] text-[#2EC4B6]"
          }`}
        >
          {beatOn ? "8-BIT BEAT: ON" : "8-BIT BEAT"}
        </button>
      </div>
    </div>
  );
}
