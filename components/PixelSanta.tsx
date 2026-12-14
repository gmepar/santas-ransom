"use client";

import { useEffect, useRef, useState } from "react";
import { playCookieChomp, playPoke } from "@/lib/sfx";

export type SantaMood = "cool" | "watching" | "nice" | "evil";

interface PixelSantaProps {
  mood?: SantaMood;
  defaultLine?: string;
  goldEyes?: boolean;
  showBribe?: boolean;
  compact?: boolean;
}

const POKE_LINES = [
  "Hands off the escrow agent.",
  "Poke me again and I double your stake.",
  "Bold move for someone who still hasn't shipped.",
  "Every poke adds two bars to your diss track.",
  "Deal with it. Coal dispatched. Now get back to work.",
  "Still poking? Your friend already picked out dinner.",
];

const COOKIE_LINES = [
  "Thanks for the cookie. Still texting your friend if you flake.",
  "Chocolate chip buys zero extensions. Send photo proof.",
  "Bribe logged and eaten. Escrow stays locked.",
];

const COAL_PARTICLES = [
  { dx: "-28px", dy: "-24px", color: "#0B0F0E" },
  { dx: "28px", dy: "-26px", color: "#D9383A" },
  { dx: "-34px", dy: "4px", color: "#F2B705" },
  { dx: "34px", dy: "2px", color: "#0B0F0E" },
  { dx: "-18px", dy: "-34px", color: "#D9383A" },
  { dx: "18px", dy: "-32px", color: "#F2B705" },
  { dx: "-22px", dy: "22px", color: "#0B0F0E" },
  { dx: "24px", dy: "20px", color: "#0B0F0E" },
];

export function PixelSanta({
  mood = "cool",
  defaultLine = "Bet SOL and a secret. Text photo proof before zero, or I wire both and a diss track to your friend.",
  goldEyes = false,
  showBribe = false,
  compact = false,
}: PixelSantaProps) {
  const spriteRef = useRef<HTMLButtonElement | null>(null);
  const evilTimerRef = useRef<number | null>(null);
  const cookieTimerRef = useRef<number | null>(null);
  const shadesTimerRef = useRef<number | null>(null);

  const [pokeCount, setPokeCount] = useState(0);
  const [cookieCount, setCookieCount] = useState(0);
  const [customLine, setCustomLine] = useState<string | null>(null);
  const [forcedEvil, setForcedEvil] = useState(false);
  const [shadesDropKey, setShadesDropKey] = useState(0);
  const [coalBurstKey, setCoalBurstKey] = useState(0);
  const [cookieAnimKey, setCookieAnimKey] = useState(0);
  const [glintOffset, setGlintOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const handleMove = (e: MouseEvent) => {
      const el = spriteRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const nx = dx > 45 ? 1 : dx < -45 ? -1 : 0;
      const ny = dy > 45 ? 1 : 0;
      setGlintOffset((prev) =>
        prev.x === nx && prev.y === ny ? prev : { x: nx, y: ny }
      );
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMove);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (evilTimerRef.current) window.clearTimeout(evilTimerRef.current);
      if (cookieTimerRef.current) window.clearTimeout(cookieTimerRef.current);
      if (shadesTimerRef.current) window.clearTimeout(shadesTimerRef.current);
    };
  }, []);

  const activeMood: SantaMood = forcedEvil ? "evil" : mood;
  const displayedLine = customLine ?? defaultLine;

  const handlePoke = () => {
    const next = pokeCount + 1;
    setPokeCount(next);
    const lineIdx = (next - 1) % POKE_LINES.length;
    setCustomLine(POKE_LINES[lineIdx]);

    const isFifth = next % 5 === 0;
    playPoke(isFifth ? 5 : next);

    if (isFifth) {
      setShadesDropKey((k) => k + 1);
      setCoalBurstKey((k) => k + 1);
      setForcedEvil(true);
      if (evilTimerRef.current) window.clearTimeout(evilTimerRef.current);
      evilTimerRef.current = window.setTimeout(() => {
        setForcedEvil(false);
      }, 2100);
    }
  };

  const handleBribe = () => {
    const next = cookieCount + 1;
    setCookieCount(next);
    playCookieChomp();
    setCookieAnimKey((k) => k + 1);
    setCustomLine(COOKIE_LINES[(next - 1) % COOKIE_LINES.length]);
    if (cookieTimerRef.current) window.clearTimeout(cookieTimerRef.current);
    cookieTimerRef.current = window.setTimeout(() => {
      // Cookie animation completes naturally
    }, 560);
  };

  const spriteSize = compact ? 84 : 112;
  const leftGlintX = 7 + Math.max(0, glintOffset.x);
  const rightGlintX = 14 + Math.max(0, glintOffset.x);
  const glintY = 11 + glintOffset.y;

  return (
    <div
      className={`flex flex-col items-start gap-4 sm:flex-row sm:items-center ${
        compact ? "gap-3" : "gap-5"
      }`}
    >
      <div className="relative shrink-0">
        <button
          ref={spriteRef}
          type="button"
          onClick={handlePoke}
          title="Poke Santa"
          aria-label="Poke Pixel Santa"
          className="group relative block cursor-pointer border-2 border-black bg-[#0B1411] p-1.5 shadow-[4px_4px_0_#000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5"
        >
          <svg
            width={spriteSize}
            height={spriteSize}
            viewBox="0 0 24 24"
            shapeRendering="crispEdges"
            className="block animate-santa-bob"
            aria-hidden="true"
          >
            {/* Subtle dark arcade sky backdrop */}
            <rect width="24" height="24" fill="#10201B" />
            {/* Tiny background pixel stars */}
            <rect x="2" y="2" width="1" height="1" fill="#2EC4B6" opacity="0.45" />
            <rect x="21" y="3" width="1" height="1" fill="#F2B705" opacity="0.55" />
            <rect x="2" y="19" width="1" height="1" fill="#FAF5E8" opacity="0.25" />

            {/* Santa red hat outline + body */}
            <rect x="8" y="2" width="7" height="1" fill="#000" />
            <rect x="6" y="3" width="2" height="1" fill="#000" />
            <rect x="8" y="3" width="7" height="1" fill="#D9383A" />
            <rect x="15" y="3" width="2" height="1" fill="#000" />

            <rect x="5" y="4" width="1" height="2" fill="#000" />
            <rect x="6" y="4" width="10" height="2" fill="#D9383A" />
            <rect x="7" y="4" width="3" height="1" fill="#EE5253" />
            <rect x="14" y="5" width="2" height="1" fill="#9E1F21" />
            <rect x="16" y="4" width="2" height="1" fill="#000" />
            <rect x="17" y="5" width="2" height="1" fill="#D9383A" />
            <rect x="19" y="5" width="1" height="1" fill="#000" />

            <rect x="4" y="6" width="1" height="1" fill="#000" />
            <rect x="5" y="6" width="12" height="1" fill="#D9383A" />
            <rect x="14" y="6" width="3" height="1" fill="#9E1F21" />
            <rect x="17" y="6" width="1" height="1" fill="#000" />

            {/* White pom-pom hanging on right */}
            <rect x="18" y="6" width="3" height="3" fill="#FAF5E8" />
            <rect x="20" y="8" width="1" height="1" fill="#D8CEB8" />
            <rect x="21" y="6" width="1" height="3" fill="#000" />
            <rect x="18" y="9" width="3" height="1" fill="#000" />

            {/* Fluffy white hat brim */}
            <rect x="3" y="7" width="1" height="2" fill="#000" />
            <rect x="4" y="7" width="14" height="2" fill="#FAF5E8" />
            <rect x="4" y="8" width="14" height="1" fill="#E6DEC8" />
            <rect x="18" y="7" width="1" height="2" fill="#000" />

            {/* Face + ears */}
            <rect x="4" y="9" width="1" height="5" fill="#000" />
            <rect x="17" y="9" width="1" height="5" fill="#000" />
            <rect x="5" y="9" width="12" height="5" fill="#F6C39A" />
            {/* Forehead shadow under brim */}
            <rect x="5" y="9" width="12" height="1" fill="#E2A47B" />
            {/* Rosy pixel cheeks */}
            <rect x="5" y="13" width="2" height="1" fill="#E57373" />
            <rect x="15" y="13" width="2" height="1" fill="#E57373" />
            {/* Pixel nose */}
            <rect x="10" y="12" width="2" height="2" fill="#E57373" />

            {/* Sunglasses group (drops on 5-poke Easter egg) */}
            <g
              key={shadesDropKey}
              className={shadesDropKey > 0 ? "animate-shades-drop" : undefined}
            >
              {/* Frame arms */}
              <rect x="4" y="10" width="14" height="1" fill="#000" />
              {/* Left lens */}
              <rect x="5" y="10" width="5" height="3" fill="#0B0F0E" />
              {/* Right lens */}
              <rect x="12" y="10" width="5" height="3" fill="#0B0F0E" />
              {/* Bridge */}
              <rect x="10" y="10" width="2" height="1" fill="#000" />

              {goldEyes ? (
                <>
                  {/* Gold $ pixel flash when raising SOL stake */}
                  <rect x="6" y="10" width="3" height="1" fill="#F2B705" />
                  <rect x="7" y="11" width="1" height="1" fill="#F2B705" />
                  <rect x="6" y="12" width="3" height="1" fill="#F2B705" />
                  <rect x="13" y="10" width="3" height="1" fill="#F2B705" />
                  <rect x="14" y="11" width="1" height="1" fill="#F2B705" />
                  <rect x="13" y="12" width="3" height="1" fill="#F2B705" />
                </>
              ) : activeMood === "evil" ? (
                <>
                  {/* Crimson mischievous glint on evil mood */}
                  <rect x={leftGlintX} y={glintY} width="2" height="1" fill="#D9383A" />
                  <rect x={rightGlintX} y={glintY} width="2" height="1" fill="#D9383A" />
                </>
              ) : activeMood === "watching" ? (
                <>
                  {/* Mint radar scanner glint when countdown is live */}
                  <rect x={leftGlintX} y={glintY} width="2" height="1" fill="#2EC4B6" />
                  <rect x={rightGlintX} y={glintY} width="2" height="1" fill="#2EC4B6" />
                </>
              ) : (
                <>
                  {/* Crisp cursor-tracking white pixel shine */}
                  <rect x={leftGlintX - 1} y={glintY - 1} width="1" height="1" fill="#FAF5E8" />
                  <rect x={leftGlintX} y={glintY} width="1" height="1" fill="#FAF5E8" />
                  <rect x={rightGlintX - 1} y={glintY - 1} width="1" height="1" fill="#FAF5E8" />
                  <rect x={rightGlintX} y={glintY} width="1" height="1" fill="#FAF5E8" />
                </>
              )}
            </g>

            {/* Beard + Mustache */}
            <rect x="3" y="14" width="1" height="5" fill="#000" />
            <rect x="18" y="14" width="1" height="5" fill="#000" />
            <rect x="4" y="14" width="14" height="5" fill="#FAF5E8" />
            <rect x="5" y="19" width="12" height="2" fill="#FAF5E8" />
            <rect x="7" y="21" width="8" height="1" fill="#E6DEC8" />
            <rect x="4" y="19" width="1" height="2" fill="#000" />
            <rect x="17" y="19" width="1" height="2" fill="#000" />
            <rect x="5" y="21" width="2" height="1" fill="#000" />
            <rect x="15" y="21" width="2" height="1" fill="#000" />
            <rect x="7" y="22" width="8" height="1" fill="#000" />
            {/* Beard sculpting shade */}
            <rect x="5" y="18" width="2" height="1" fill="#E6DEC8" />
            <rect x="15" y="18" width="2" height="1" fill="#E6DEC8" />
            <rect x="9" y="20" width="4" height="1" fill="#E6DEC8" />

            {/* Mouth expressions by mood */}
            {activeMood === "evil" ? (
              <>
                <rect x="8" y="15" width="6" height="2" fill="#0B0F0E" />
                <rect x="9" y="15" width="4" height="1" fill="#FAF5E8" />
                <rect x="10" y="16" width="2" height="1" fill="#D9383A" />
              </>
            ) : activeMood === "nice" ? (
              <>
                <rect x="9" y="16" width="4" height="1" fill="#3B1D1D" />
                <rect x="8" y="15" width="1" height="1" fill="#3B1D1D" />
                <rect x="13" y="15" width="1" height="1" fill="#3B1D1D" />
              </>
            ) : activeMood === "watching" ? (
              <rect x="9" y="16" width="4" height="1" fill="#0B0F0E" />
            ) : (
              /* Cool sly smirk */
              <>
                <rect x="9" y="16" width="4" height="1" fill="#3B1D1D" />
                <rect x="13" y="15" width="2" height="1" fill="#3B1D1D" />
              </>
            )}

            {/* Red suit shoulders + gold clasp */}
            <rect x="2" y="21" width="3" height="3" fill="#D9383A" />
            <rect x="17" y="21" width="3" height="3" fill="#D9383A" />
            <rect x="5" y="22" width="2" height="2" fill="#D9383A" />
            <rect x="15" y="22" width="2" height="2" fill="#D9383A" />
            <rect x="10" y="23" width="2" height="1" fill="#F2B705" />

            {/* Nice mood: grudging pixel thumbs-up on right */}
            {activeMood === "nice" && (
              <g>
                <rect x="20" y="14" width="1" height="2" fill="#F6C39A" />
                <rect x="19" y="16" width="3" height="3" fill="#F6C39A" />
                <rect x="19" y="19" width="3" height="2" fill="#FAF5E8" />
                <rect x="22" y="16" width="1" height="4" fill="#000" />
              </g>
            )}
          </svg>

          <span className="mt-1 block text-center font-pixel text-[9px] uppercase tracking-wider text-[#9FB3A9] group-hover:text-[#F2B705]">
            {activeMood === "evil"
              ? "EVIL MODE"
              : activeMood === "nice"
              ? "CLEARED"
              : activeMood === "watching"
              ? "WATCHING"
              : "POKE ME"}
          </span>
        </button>

        {/* 5-poke coal particle burst */}
        {coalBurstKey > 0 && (
          <div
            key={coalBurstKey}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            {COAL_PARTICLES.map((p, idx) => (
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

        {/* Flying pixel cookie chomp animation */}
        {cookieAnimKey > 0 && (
          <svg
            key={cookieAnimKey}
            width="22"
            height="22"
            viewBox="0 0 8 8"
            shapeRendering="crispEdges"
            className="animate-cookie-chomp pointer-events-none absolute -right-4 bottom-8"
            aria-hidden="true"
          >
            <rect x="2" y="1" width="4" height="6" fill="#C68642" />
            <rect x="1" y="2" width="6" height="4" fill="#C68642" />
            <rect x="2" y="2" width="1" height="1" fill="#3A1F0D" />
            <rect x="5" y="3" width="1" height="1" fill="#3A1F0D" />
            <rect x="3" y="5" width="1" height="1" fill="#3A1F0D" />
          </svg>
        )}
      </div>

      {/* Speech bubble + optional cookie bribe */}
      <div className="min-w-0 flex-1">
        <div className="relative border-2 border-black bg-[#FAF5E8] px-4 py-3 text-[#0B0F0E] shadow-[3px_3px_0_#000]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-[10px] font-bold uppercase tracking-wider text-[#D9383A]">
              SANTA CLAUS · ESCROW DESK
            </span>
            {pokeCount > 0 && (
              <span className="font-pixel text-[9px] uppercase text-[#4A5550]">
                POKES: {pokeCount}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs font-medium leading-relaxed sm:text-sm">
            &ldquo;{displayedLine}&rdquo;
          </p>
        </div>

        {showBribe && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBribe}
              className="pixel-btn inline-flex items-center gap-2 bg-[#F2B705] px-2.5 py-1 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E] hover:bg-[#FFD043]"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 8 8"
                shapeRendering="crispEdges"
                aria-hidden="true"
              >
                <rect x="2" y="1" width="4" height="6" fill="#8D5524" />
                <rect x="1" y="2" width="6" height="4" fill="#A66A38" />
                <rect x="2" y="2" width="1" height="1" fill="#2A1407" />
                <rect x="5" y="3" width="1" height="1" fill="#2A1407" />
                <rect x="3" y="5" width="1" height="1" fill="#2A1407" />
              </svg>
              Offer Cookie
            </button>
            <span className="text-[11px] text-[#9FB3A9]">
              Click Santa to poke (try 5x)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
