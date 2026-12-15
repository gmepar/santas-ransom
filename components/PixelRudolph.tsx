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
  { dx: "-22px", dy: "-18px", color: "#f43f5e" },
  { dx: "24px", dy: "-16px", color: "#fbbf24" },
  { dx: "-26px", dy: "6px", color: "#38bdf8" },
  { dx: "26px", dy: "8px", color: "#f43f5e" },
  { dx: "0px", dy: "-26px", color: "#fb7185" },
  { dx: "0px", dy: "22px", color: "#34d399" },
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
      <div
        className={
          compact ? "relative shrink-0" : "flex flex-col items-center"
        }
      >
        <div className="relative inline-block">
          <button
            type="button"
            onClick={handleBoop}
            title="Don't boop the nose"
            aria-label="Boop Rudolph's glowing red nose"
            className={`group relative block cursor-pointer border-2 bg-[#070b17] p-2 shadow-[4px_4px_0_#040710] active:translate-y-[2px] ${
              isHyped ? "border-[#f43f5e]" : "border-[#3b4d82]"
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
              {/* Midnight North Pole studio backdrop */}
              <rect width="24" height="24" fill="#0b1224" />
              {/* Studio equalizer pips */}
              <rect x="2" y="18" width="1" height="3" fill="#38bdf8" opacity="0.6" />
              <rect x="4" y="19" width="1" height="2" fill="#34d399" opacity="0.6" />
              <rect
                x="20"
                y="17"
                width="1"
                height="4"
                fill="#f43f5e"
                opacity={isHyped ? "1" : "0.55"}
              />
              <rect x="22" y="19" width="1" height="2" fill="#fbbf24" opacity="0.65" />

              {/* Antlers */}
              <rect x="4" y="2" width="1" height="3" fill="#92400e" />
              <rect x="5" y="4" width="2" height="1" fill="#78350f" />
              <rect x="6" y="1" width="1" height="5" fill="#92400e" />
              <rect x="7" y="5" width="1" height="2" fill="#78350f" />

              <rect x="19" y="2" width="1" height="3" fill="#92400e" />
              <rect x="17" y="4" width="2" height="1" fill="#78350f" />
              <rect x="17" y="1" width="1" height="5" fill="#92400e" />
              <rect x="16" y="5" width="1" height="2" fill="#78350f" />

              {/* Frost cyan & gold studio headphones headband */}
              <rect x="7" y="5" width="10" height="1" fill="#38bdf8" />
              <rect x="6" y="6" width="1" height="2" fill="#38bdf8" />
              <rect x="17" y="6" width="1" height="2" fill="#38bdf8" />

              {/* Reindeer ears */}
              <rect x="4" y="8" width="2" height="2" fill="#a16207" />
              <rect x="5" y="9" width="1" height="1" fill="#fde68a" />
              <rect x="18" y="8" width="2" height="2" fill="#a16207" />
              <rect x="18" y="9" width="1" height="1" fill="#fde68a" />

              {/* Headphone ear cups */}
              <rect x="5" y="10" width="2" height="4" fill="#040710" />
              <rect x="5" y="11" width="1" height="2" fill="#f43f5e" />
              <rect x="17" y="10" width="2" height="4" fill="#040710" />
              <rect x="18" y="11" width="1" height="2" fill="#f43f5e" />

              {/* Reindeer head */}
              <rect x="7" y="6" width="10" height="1" fill="#040710" />
              <rect x="7" y="7" width="10" height="7" fill="#b45309" />
              <rect x="8" y="7" width="8" height="1" fill="#d97706" />

              {/* Shifty mischievous side-eye */}
              {mood === "bored" && !isHyped ? (
                <>
                  <rect x="8" y="10" width="3" height="1" fill="#040710" />
                  <rect x="13" y="10" width="3" height="1" fill="#040710" />
                </>
              ) : (
                <>
                  <rect x="8" y="9" width="3" height="2" fill="#f8fafc" />
                  <rect x="13" y="9" width="3" height="2" fill="#f8fafc" />
                  <rect
                    x={isHyped ? "9" : "10"}
                    y="10"
                    width="1"
                    height="1"
                    fill="#040710"
                  />
                  <rect
                    x={isHyped ? "14" : "15"}
                    y="10"
                    width="1"
                    height="1"
                    fill="#040710"
                  />
                  <rect x="8" y="8" width="3" height="1" fill="#451a03" />
                  <rect x="13" y="8" width="3" height="1" fill="#451a03" />
                </>
              )}

              {/* Snout + muzzle */}
              <rect x="6" y="13" width="12" height="5" fill="#d97706" />
              <rect x="7" y="14" width="10" height="3" fill="#fde68a" />
              <rect x="6" y="18" width="12" height="1" fill="#040710" />

              {/* Cheeky smirk under snout */}
              <rect x="9" y="16" width="5" height="1" fill="#451a03" />
              {isHyped && (
                <rect x="14" y="15" width="1" height="1" fill="#451a03" />
              )}

              {/* Glowing Red Pixel Nose Beacon */}
              {isHyped && (
                <>
                  <rect
                    x="9"
                    y="11"
                    width="6"
                    height="5"
                    fill="#f43f5e"
                    opacity="0.35"
                  />
                  <rect
                    x="10"
                    y="11"
                    width="4"
                    height="1"
                    fill="#fda4af"
                    opacity="0.6"
                  />
                </>
              )}
              <rect
                x="10"
                y="12"
                width="4"
                height="3"
                fill="#e11d48"
                className="animate-nose-beacon"
              />
              <rect
                x="11"
                y="12"
                width="2"
                height="1"
                fill={isHyped ? "#ffffff" : "#fda4af"}
              />

              {/* Red scarf + gold chain + midnight jacket */}
              <rect x="5" y="19" width="14" height="3" fill="#9f1239" />
              <rect x="6" y="19" width="12" height="1" fill="#f43f5e" />
              <rect x="9" y="20" width="6" height="1" fill="#fbbf24" />
              <rect x="11" y="21" width="2" height="2" fill="#fbbf24" />
              <rect x="4" y="22" width="16" height="2" fill="#192340" />
            </svg>

            <span
              className={`mt-1.5 block text-center font-mono text-[12px] font-bold uppercase tracking-wide ${
                isHyped ? "text-[#f43f5e]" : "text-[#38bdf8]"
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
                  className="animate-coal-pop absolute h-2 w-2 border border-[#040710]"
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
        <div className="noir-parchment px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[12px] font-bold uppercase tracking-wide text-[#e11d48]">
              RUDOLPH THE SNITCH
            </span>
            {boopCount > 0 && (
              <span className="font-mono text-[12px] font-semibold text-[#475569]">
                BOOPS: {boopCount}
              </span>
            )}
          </div>
          <p className="mt-1.5 font-mono text-[13px] font-medium leading-[1.5] text-[#0f172a]">
            &ldquo;{displayedLine}&rdquo;
          </p>
        </div>

        {!compact && (
          <button
            type="button"
            onClick={handleBoop}
            className="pixel-btn w-full bg-[#e11d48] px-3 py-2 font-pixel text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#f43f5e]"
          >
            DON&apos;T BOOP THE NOSE
          </button>
        )}
      </div>
    </div>
  );
}
