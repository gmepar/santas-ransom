"use client";

import { useEffect, useRef, useState } from "react";
import { playRudolphHonk } from "@/lib/sfx";

export type RudolphMood = "snitch" | "hyped" | "bored";

interface PixelRudolphProps {
  mood?: RudolphMood;
  defaultLine?: string;
  alertActive?: boolean;
  alertLine?: string | null;
  compact?: boolean;
}

const BOOP_LINES = [
  "Touch the nose again and I leak your browser history.",
  "Already warming up the mic for your diss track.",
  "Santa's the boss. I'm the snitch.",
  "Go ahead, flake. My nose is literally a snitch radar.",
  "Keep booping. Beat's already bounced at 92 BPM.",
  "Your friend's number is on speed dial. Try me.",
];

const NOSE_SPARKS = [
  { dx: "-22px", dy: "-18px", color: "#D9383A" },
  { dx: "24px", dy: "-16px", color: "#F5B841" },
  { dx: "-26px", dy: "6px", color: "#F5B841" },
  { dx: "26px", dy: "8px", color: "#D9383A" },
  { dx: "0px", dy: "-26px", color: "#FF6B6B" },
  { dx: "0px", dy: "22px", color: "#F2A93B" },
];

export function PixelRudolph({
  mood = "snitch",
  defaultLine = "Santa holds your secret. I run the wiretap and produce your diss track.",
  alertActive = false,
  alertLine = null,
  compact = false,
}: PixelRudolphProps) {
  const [boopCount, setBoopCount] = useState(0);
  const [customLine, setCustomLine] = useState<string | null>(null);
  const [beaconFlash, setBeaconFlash] = useState(false);
  const [sparkKey, setSparkKey] = useState(0);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const handleBoop = () => {
    const next = boopCount + 1;
    setBoopCount(next);
    playRudolphHonk(next);
    setCustomLine(BOOP_LINES[(next - 1) % BOOP_LINES.length]);
    setBeaconFlash(true);
    setSparkKey((k) => k + 1);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setBeaconFlash(false);
    }, 1500);
  };

  const isHyped = beaconFlash || alertActive || mood === "hyped";
  const displayedLine =
    (alertActive && alertLine) || customLine || defaultLine;
  const spriteSize = compact ? 76 : 96;

  return (
    <div className={compact ? "flex items-center gap-3" : "space-y-3"}>
      <div className={compact ? "relative shrink-0" : "flex flex-col items-center"}>
        <div className="relative inline-block">
          <button
            type="button"
            onClick={handleBoop}
            title="Don't boop the nose"
            aria-label="Boop Rudolph's glowing red nose"
            className={`group relative block cursor-pointer border-2 bg-[#100906] p-1.5 shadow-[3px_3px_0_#070402] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 ${
              isHyped ? "border-[#D9383A]" : "border-[#8C6239]"
            }`}
          >
            <svg
              width={spriteSize}
              height={spriteSize}
              viewBox="0 0 24 24"
              shapeRendering="crispEdges"
              className="block animate-santa-bob"
              aria-hidden="true"
            >
              {/* Warm studio walnut backdrop */}
              <rect width="24" height="24" fill="#170E09" />
              {/* Cozy studio equalizer pips in background */}
              <rect x="2" y="18" width="1" height="3" fill="#8C6239" opacity="0.45" />
              <rect x="4" y="19" width="1" height="2" fill="#D9A05B" opacity="0.45" />
              <rect x="20" y="17" width="1" height="4" fill="#D9383A" opacity={isHyped ? "0.9" : "0.4"} />
              <rect x="22" y="19" width="1" height="2" fill="#F5B841" opacity="0.45" />

              {/* Antlers */}
              <rect x="4" y="2" width="1" height="3" fill="#7D5132" />
              <rect x="5" y="4" width="2" height="1" fill="#5A3820" />
              <rect x="6" y="1" width="1" height="5" fill="#7D5132" />
              <rect x="7" y="5" width="1" height="2" fill="#5A3820" />

              <rect x="19" y="2" width="1" height="3" fill="#7D5132" />
              <rect x="17" y="4" width="2" height="1" fill="#5A3820" />
              <rect x="17" y="1" width="1" height="5" fill="#7D5132" />
              <rect x="16" y="5" width="1" height="2" fill="#5A3820" />

              {/* Brass studio headphones headband */}
              <rect x="7" y="5" width="10" height="1" fill="#D9A05B" />
              <rect x="6" y="6" width="1" height="2" fill="#D9A05B" />
              <rect x="17" y="6" width="1" height="2" fill="#D9A05B" />

              {/* Reindeer ears */}
              <rect x="4" y="8" width="2" height="2" fill="#9A633A" />
              <rect x="5" y="9" width="1" height="1" fill="#E2B28B" />
              <rect x="18" y="8" width="2" height="2" fill="#9A633A" />
              <rect x="18" y="9" width="1" height="1" fill="#E2B28B" />

              {/* Headphone ear cups */}
              <rect x="5" y="10" width="2" height="4" fill="#0B0705" />
              <rect x="5" y="11" width="1" height="2" fill="#D9383A" />
              <rect x="17" y="10" width="2" height="4" fill="#0B0705" />
              <rect x="18" y="11" width="1" height="2" fill="#D9383A" />

              {/* Reindeer head */}
              <rect x="7" y="6" width="10" height="1" fill="#0B0705" />
              <rect x="7" y="7" width="10" height="7" fill="#A66B40" />
              <rect x="8" y="7" width="8" height="1" fill="#BC7D4E" />

              {/* Shifty mischievous side-eye */}
              {mood === "bored" && !isHyped ? (
                <>
                  <rect x="8" y="10" width="3" height="1" fill="#0B0705" />
                  <rect x="13" y="10" width="3" height="1" fill="#0B0705" />
                </>
              ) : (
                <>
                  <rect x="8" y="9" width="3" height="2" fill="#F7EAD7" />
                  <rect x="13" y="9" width="3" height="2" fill="#F7EAD7" />
                  {/* Side-eye pupils */}
                  <rect
                    x={isHyped ? "9" : "10"}
                    y="10"
                    width="1"
                    height="1"
                    fill="#0B0705"
                  />
                  <rect
                    x={isHyped ? "14" : "15"}
                    y="10"
                    width="1"
                    height="1"
                    fill="#0B0705"
                  />
                  {/* Sly eyebrows */}
                  <rect x="8" y="8" width="3" height="1" fill="#5A3820" />
                  <rect x="13" y="8" width="3" height="1" fill="#5A3820" />
                </>
              )}

              {/* Snout + muzzle */}
              <rect x="6" y="13" width="12" height="5" fill="#C98D5F" />
              <rect x="7" y="14" width="10" height="3" fill="#E5C19B" />
              <rect x="6" y="18" width="12" height="1" fill="#0B0705" />

              {/* Cheeky smirk under snout */}
              <rect x="9" y="16" width="5" height="1" fill="#4A2716" />
              {isHyped && <rect x="14" y="15" width="1" height="1" fill="#4A2716" />}

              {/* Glowing Red Pixel Nose Beacon */}
              {isHyped && (
                <>
                  <rect
                    x="9"
                    y="11"
                    width="6"
                    height="5"
                    fill="#D9383A"
                    opacity="0.35"
                  />
                  <rect
                    x="10"
                    y="11"
                    width="4"
                    height="1"
                    fill="#FF6B6B"
                    opacity="0.55"
                  />
                </>
              )}
              <rect
                x="10"
                y="12"
                width="4"
                height="3"
                fill="#D9383A"
                className="animate-nose-beacon"
              />
              <rect
                x="11"
                y="12"
                width="2"
                height="1"
                fill={isHyped ? "#FFF3D6" : "#FF7B7B"}
              />

              {/* Red festive scarf + brass chain */}
              <rect x="5" y="19" width="14" height="3" fill="#9E2123" />
              <rect x="6" y="19" width="12" height="1" fill="#D9383A" />
              <rect x="9" y="20" width="6" height="1" fill="#F5B841" />
              <rect x="11" y="21" width="2" height="2" fill="#F5B841" />
              <rect x="4" y="22" width="16" height="2" fill="#261912" />
            </svg>

            <span
              className={`mt-1 block text-center font-pixel text-[9px] uppercase tracking-wider ${
                isHyped ? "text-[#D9383A]" : "text-[#D9A05B]"
              }`}
            >
              {isHyped ? "SNITCH RADAR ON" : "RUDOLPH · STUDIO"}
            </span>
          </button>

          {sparkKey > 0 && (
            <div
              key={sparkKey}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              aria-hidden="true"
            >
              {NOSE_SPARKS.map((p, idx) => (
                <span
                  key={idx}
                  className="animate-coal-pop absolute h-2 w-2 border border-black"
                  style={
                    {
                      backgroundColor: p.color,
                      "--dx": p.dx,
                      "--dy": p.dy,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="noir-parchment px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[9px] font-bold uppercase text-[#D9383A]">
              RUDOLPH THE SNITCH
            </span>
            {boopCount > 0 && (
              <span className="font-pixel text-[9px] text-[#6B503B]">
                BOOPS: {boopCount}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-medium leading-relaxed text-[#1A100A]">
            &ldquo;{displayedLine}&rdquo;
          </p>
        </div>

        {!compact && (
          <button
            type="button"
            onClick={handleBoop}
            className="pixel-btn w-full bg-[#D9383A] px-3 py-2 font-pixel text-[10px] font-bold uppercase tracking-wide text-[#F7EAD7] hover:bg-[#E8484A]"
          >
            DON&apos;T BOOP THE NOSE
          </button>
        )}
      </div>
    </div>
  );
}
