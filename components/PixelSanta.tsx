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
  layout?: "rail" | "row";
}

const POKE_LINES = [
  "I said DON'T poke the ransom boss.",
  "Poke me again and I turn your pact NUCLEAR.",
  "Bold move for someone who still hasn't shipped.",
  "Every poke adds two bars to Rudolph's diss track.",
  "Deal with it. Coal dispatched. Clock is ticking.",
  "Still poking? Your witness is waiting for the leak.",
];

const COOKIE_LINES = [
  "Nice bribe. Still snitching if you flake.",
  "Chocolate chip buys zero extensions. Send photo proof.",
  "Cookie accepted. Confession stays bolted shut.",
];

const COAL_PARTICLES = [
  { dx: "-28px", dy: "-24px", color: "#0B0705" },
  { dx: "28px", dy: "-26px", color: "#D9383A" },
  { dx: "-34px", dy: "4px", color: "#F5B841" },
  { dx: "34px", dy: "2px", color: "#0B0705" },
  { dx: "-18px", dy: "-34px", color: "#D9383A" },
  { dx: "18px", dy: "-32px", color: "#F5B841" },
  { dx: "-22px", dy: "22px", color: "#0B0705" },
  { dx: "24px", dy: "20px", color: "#0B0705" },
];

export function PixelSanta({
  mood = "cool",
  defaultLine = "Risk your secret that you'll actually finish. Spoiler: you won't.",
  goldEyes = false,
  showBribe = false,
  compact = false,
  layout = "row",
}: PixelSantaProps) {
  const spriteRef = useRef<HTMLButtonElement | null>(null);
  const evilTimerRef = useRef<number | null>(null);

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
  };

  const spriteSize = compact ? 76 : layout === "rail" ? 96 : 108;
  const leftGlintX = 7 + Math.max(0, glintOffset.x);
  const rightGlintX = 14 + Math.max(0, glintOffset.x);
  const glintY = 11 + glintOffset.y;

  const containerClass =
    layout === "rail"
      ? "space-y-3"
      : `flex flex-col items-start gap-3 sm:flex-row sm:items-center`;

  return (
    <div className={containerClass}>
      <div
        className={
          layout === "rail"
            ? "flex flex-col items-center"
            : "relative shrink-0"
        }
      >
        <div className="relative inline-block">
          <button
            ref={spriteRef}
            type="button"
            onClick={handlePoke}
            title="Don't poke Santa"
            aria-label="Poke Pixel Santa"
            className={`group relative block cursor-pointer border-2 bg-[#100906] p-1.5 shadow-[3px_3px_0_#070402] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 ${
              activeMood === "evil"
                ? "border-[#D9383A]"
                : goldEyes
                ? "border-[#F5B841]"
                : "border-[#8C6239]"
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
              {/* Cozy walnut tavern backdrop */}
              <rect width="24" height="24" fill="#1A110B" />
              {/* Warm fireplace / holiday lights pixels in backdrop */}
              <rect x="2" y="2" width="1" height="1" fill="#F5B841" opacity="0.65" />
              <rect x="21" y="3" width="1" height="1" fill="#D9383A" opacity="0.65" />
              <rect x="2" y="18" width="1" height="1" fill="#D9A05B" opacity="0.45" />
              <rect x="21" y="19" width="1" height="1" fill="#F5B841" opacity="0.45" />

              {/* Santa red hat */}
              <rect x="8" y="2" width="7" height="1" fill="#070402" />
              <rect x="6" y="3" width="2" height="1" fill="#070402" />
              <rect x="8" y="3" width="7" height="1" fill="#D9383A" />
              <rect x="15" y="3" width="2" height="1" fill="#070402" />

              <rect x="5" y="4" width="1" height="2" fill="#070402" />
              <rect x="6" y="4" width="10" height="2" fill="#D9383A" />
              <rect x="7" y="4" width="3" height="1" fill="#EE5253" />
              <rect x="14" y="5" width="2" height="1" fill="#9E1F21" />
              <rect x="16" y="4" width="2" height="1" fill="#070402" />
              <rect x="17" y="5" width="2" height="1" fill="#D9383A" />
              <rect x="19" y="5" width="1" height="1" fill="#070402" />

              <rect x="4" y="6" width="1" height="1" fill="#070402" />
              <rect x="5" y="6" width="12" height="1" fill="#D9383A" />
              <rect x="14" y="6" width="3" height="1" fill="#9E1F21" />
              <rect x="17" y="6" width="1" height="1" fill="#070402" />

              {/* White pom-pom */}
              <rect x="18" y="6" width="3" height="3" fill="#F7EAD7" />
              <rect x="20" y="8" width="1" height="1" fill="#D9C5A9" />
              <rect x="21" y="6" width="1" height="3" fill="#070402" />
              <rect x="18" y="9" width="3" height="1" fill="#070402" />

              {/* Hat brim */}
              <rect x="3" y="7" width="1" height="2" fill="#070402" />
              <rect x="4" y="7" width="14" height="2" fill="#F7EAD7" />
              <rect x="4" y="8" width="14" height="1" fill="#E3D2BA" />
              <rect x="18" y="7" width="1" height="2" fill="#070402" />

              {/* Face */}
              <rect x="4" y="9" width="1" height="5" fill="#070402" />
              <rect x="17" y="9" width="1" height="5" fill="#070402" />
              <rect x="5" y="9" width="12" height="5" fill="#F6C39A" />
              <rect x="5" y="9" width="12" height="1" fill="#E2A47B" />
              <rect x="5" y="13" width="2" height="1" fill="#E57373" />
              <rect x="15" y="13" width="2" height="1" fill="#E57373" />
              <rect x="10" y="12" width="2" height="2" fill="#E57373" />

              {/* Sunglasses group */}
              <g
                key={shadesDropKey}
                className={shadesDropKey > 0 ? "animate-shades-drop" : undefined}
              >
                <rect x="4" y="10" width="14" height="1" fill="#070402" />
                <rect x="5" y="10" width="5" height="3" fill="#0B0705" />
                <rect x="12" y="10" width="5" height="3" fill="#0B0705" />
                <rect x="10" y="10" width="2" height="1" fill="#070402" />

                {goldEyes ? (
                  <>
                    <rect x="6" y="10" width="3" height="1" fill="#F5B841" />
                    <rect x="7" y="11" width="1" height="1" fill="#F5B841" />
                    <rect x="6" y="12" width="3" height="1" fill="#F5B841" />
                    <rect x="13" y="10" width="3" height="1" fill="#F5B841" />
                    <rect x="14" y="11" width="1" height="1" fill="#F5B841" />
                    <rect x="13" y="12" width="3" height="1" fill="#F5B841" />
                  </>
                ) : activeMood === "evil" ? (
                  <>
                    <rect x={leftGlintX} y={glintY} width="2" height="1" fill="#D9383A" />
                    <rect x={rightGlintX} y={glintY} width="2" height="1" fill="#D9383A" />
                  </>
                ) : activeMood === "watching" ? (
                  <>
                    <rect x={leftGlintX} y={glintY} width="2" height="1" fill="#4CD4A9" />
                    <rect x={rightGlintX} y={glintY} width="2" height="1" fill="#4CD4A9" />
                  </>
                ) : (
                  <>
                    <rect x={leftGlintX - 1} y={glintY - 1} width="1" height="1" fill="#F5B841" />
                    <rect x={leftGlintX} y={glintY} width="1" height="1" fill="#F7EAD7" />
                    <rect x={rightGlintX - 1} y={glintY - 1} width="1" height="1" fill="#F5B841" />
                    <rect x={rightGlintX} y={glintY} width="1" height="1" fill="#F7EAD7" />
                  </>
                )}
              </g>

              {/* Fluffy Beard */}
              <rect x="3" y="14" width="1" height="5" fill="#070402" />
              <rect x="18" y="14" width="1" height="5" fill="#070402" />
              <rect x="4" y="14" width="14" height="5" fill="#F7EAD7" />
              <rect x="5" y="19" width="12" height="2" fill="#F7EAD7" />
              <rect x="7" y="21" width="8" height="1" fill="#E3D2BA" />
              <rect x="4" y="19" width="1" height="2" fill="#070402" />
              <rect x="17" y="19" width="1" height="2" fill="#070402" />
              <rect x="5" y="21" width="2" height="1" fill="#070402" />
              <rect x="15" y="21" width="2" height="1" fill="#070402" />
              <rect x="7" y="22" width="8" height="1" fill="#070402" />
              <rect x="5" y="18" width="2" height="1" fill="#E3D2BA" />
              <rect x="15" y="18" width="2" height="1" fill="#E3D2BA" />
              <rect x="9" y="20" width="4" height="1" fill="#E3D2BA" />

              {/* Mouth expressions */}
              {activeMood === "evil" ? (
                <>
                  <rect x="8" y="15" width="6" height="2" fill="#0B0705" />
                  <rect x="9" y="15" width="4" height="1" fill="#F7EAD7" />
                  <rect x="10" y="16" width="2" height="1" fill="#D9383A" />
                </>
              ) : activeMood === "nice" ? (
                <>
                  <rect x="9" y="16" width="4" height="1" fill="#3B1D1D" />
                  <rect x="8" y="15" width="1" height="1" fill="#3B1D1D" />
                  <rect x="13" y="15" width="1" height="1" fill="#3B1D1D" />
                </>
              ) : activeMood === "watching" ? (
                <rect x="9" y="16" width="4" height="1" fill="#0B0705" />
              ) : (
                <>
                  <rect x="9" y="16" width="4" height="1" fill="#3B1D1D" />
                  <rect x="13" y="15" width="2" height="1" fill="#3B1D1D" />
                </>
              )}

              {/* Red suit + brass buckle */}
              <rect x="2" y="21" width="3" height="3" fill="#D9383A" />
              <rect x="17" y="21" width="3" height="3" fill="#D9383A" />
              <rect x="5" y="22" width="2" height="2" fill="#D9383A" />
              <rect x="15" y="22" width="2" height="2" fill="#D9383A" />
              <rect x="10" y="23" width="2" height="1" fill="#F5B841" />

              {activeMood === "nice" && (
                <g>
                  <rect x="20" y="14" width="1" height="2" fill="#F6C39A" />
                  <rect x="19" y="16" width="3" height="3" fill="#F6C39A" />
                  <rect x="19" y="19" width="3" height="2" fill="#F7EAD7" />
                  <rect x="22" y="16" width="1" height="4" fill="#070402" />
                </g>
              )}
            </svg>

            <span className="mt-1 block text-center font-pixel text-[9px] uppercase tracking-wider text-[#D9A05B] group-hover:text-[#F5B841]">
              {activeMood === "evil"
                ? "EVIL MODE"
                : activeMood === "nice"
                ? "CLEARED"
                : activeMood === "watching"
                ? "WATCHING"
                : "RANSOM BOSS"}
            </span>
          </button>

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
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="noir-parchment px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-[9px] font-bold uppercase text-[#D9383A]">
              SANTA · RANSOM BOSS
            </span>
            {pokeCount > 0 && (
              <span className="font-pixel text-[9px] text-[#6B503B]">
                POKES: {pokeCount}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-medium leading-relaxed text-[#1A100A]">
            &ldquo;{displayedLine}&rdquo;
          </p>
        </div>

        {showBribe && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePoke}
              className="pixel-btn bg-[#261912] px-2 py-2 font-pixel text-[9px] font-bold uppercase text-[#F7EAD7] hover:bg-[#3A261B]"
            >
              DON&apos;T POKE ME
            </button>
            <button
              type="button"
              onClick={handleBribe}
              className="pixel-btn inline-flex items-center justify-center gap-1.5 bg-[#F2A93B] px-2 py-2 font-pixel text-[9px] font-bold uppercase text-[#130C08] hover:bg-[#F5B841]"
            >
              <svg
                width="12"
                height="12"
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
              DON&apos;T FEED HIM
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
