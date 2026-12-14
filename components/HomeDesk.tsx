"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { playClick } from "@/lib/sfx";
import type { PublicRansomCase, RedactedTurn, StoreCounts } from "@/lib/types";
import { BrowserTester } from "./BrowserTester";
import { PixelSanta } from "./PixelSanta";
import { RansomForm } from "./RansomForm";
import { StatusBar } from "./StatusBar";
import { WallOfShame } from "./WallOfShame";

interface HomeDeskProps {
  initialRansoms: PublicRansomCase[];
  initialTurns: RedactedTurn[];
  initialCounts: StoreCounts;
  smsHref: string;
  linqNumber: string;
  linqLive: boolean;
}

type ActiveTab = "text" | "create";

function formatShortTime(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(11, 16) + " UTC";
  } catch {
    return "";
  }
}

function actionBadgeLabel(action: RedactedTurn["action"]): string {
  switch (action) {
    case "START":
      return "CHECK-IN";
    case "CREATE":
      return "PACT LOCKED";
    case "PROOF":
      return "PROOF SENT";
    case "FAIL":
      return "BUSTED";
    default:
      return "UPDATE";
  }
}

export function HomeDesk({
  initialRansoms,
  initialTurns,
  initialCounts,
  smsHref,
  linqNumber,
  linqLive,
}: HomeDeskProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("text");
  const [ransoms, setRansoms] = useState<PublicRansomCase[]>(initialRansoms);
  const [turns, setTurns] = useState<RedactedTurn[]>(initialTurns);
  const [counts, setCounts] = useState<StoreCounts>(initialCounts);
  const [refreshing, setRefreshing] = useState(false);
  const [goldEyes, setGoldEyes] = useState(false);
  const goldTimerRef = useRef<number | null>(null);

  const flashGoldEyes = useCallback(() => {
    setGoldEyes(true);
    if (goldTimerRef.current) window.clearTimeout(goldTimerRef.current);
    goldTimerRef.current = window.setTimeout(() => {
      setGoldEyes(false);
    }, 900);
  }, []);

  useEffect(() => {
    return () => {
      if (goldTimerRef.current) window.clearTimeout(goldTimerRef.current);
    };
  }, []);

  const refreshLiveFeeds = useCallback(async () => {
    setRefreshing(true);
    try {
      const [turnsRes, ransomsRes] = await Promise.all([
        fetch("/api/turns", { cache: "no-store" }),
        fetch("/api/ransoms", { cache: "no-store" }),
      ]);
      if (turnsRes.ok) {
        const tData = (await turnsRes.json()) as {
          turns?: RedactedTurn[];
          counts?: StoreCounts;
        };
        if (tData.turns) setTurns(tData.turns);
        if (tData.counts) setCounts(tData.counts);
      }
      if (ransomsRes.ok) {
        const rData = (await ransomsRes.json()) as {
          ransoms?: PublicRansomCase[];
          counts?: StoreCounts;
        };
        if (rData.ransoms) setRansoms(rData.ransoms);
        if (rData.counts) setCounts(rData.counts);
      }
    } catch {
      // Keep last known snapshot
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetch("/api/visit", { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { counts?: StoreCounts } | null) => {
        if (data?.counts) setCounts(data.counts);
      })
      .catch(() => {});
  }, []);

  const switchTab = (next: ActiveTab) => {
    if (next === activeTab) return;
    playClick();
    setActiveTab(next);
  };

  return (
    <main className="relative z-10 mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      {/* 1. Compact Pixel Status Bar */}
      <StatusBar counts={counts} />

      {/* 2. Pixel Santa Hero + 3-Step Visual Guide */}
      <section className="pixel-panel mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
          <h1 className="font-pixel text-2xl font-bold tracking-tight text-[#FAF5E8] sm:text-3xl">
            SANTA&apos;S <span className="text-[#D9383A]">RANSOM</span>
          </h1>
          <span className="border-2 border-black bg-[#F2B705] px-2 py-0.5 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]">
            NO SIGN-IN · FREE DEMO
          </span>
        </div>

        <div className="mt-4">
          <PixelSanta
            mood="cool"
            showBribe
            goldEyes={goldEyes}
            defaultLine="Bet SOL and a secret on your deadline. Text photo proof before zero, or I send both and a diss track to your friend."
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 border-t-2 border-black pt-4 sm:grid-cols-3">
          <div className="pixel-inset flex items-center gap-2.5 px-3 py-2">
            <span className="bg-[#D9383A] px-1.5 py-0.5 font-pixel text-xs font-bold text-[#FAF5E8]">
              01
            </span>
            <span className="text-xs text-[#FAF5E8]">Bet SOL &amp; a secret</span>
          </div>
          <div className="pixel-inset flex items-center gap-2.5 px-3 py-2">
            <span className="bg-[#F2B705] px-1.5 py-0.5 font-pixel text-xs font-bold text-[#0B0F0E]">
              02
            </span>
            <span className="text-xs text-[#FAF5E8]">Text photo proof</span>
          </div>
          <div className="pixel-inset flex items-center gap-2.5 px-3 py-2">
            <span className="bg-[#2EC4B6] px-1.5 py-0.5 font-pixel text-xs font-bold text-[#0B0F0E]">
              03
            </span>
            <span className="text-xs text-[#FAF5E8]">Pass or get roasted</span>
          </div>
        </div>
      </section>

      {/* 3. Single Centered Tabbed Workspace */}
      <section className="mt-6">
        <div
          className="grid grid-cols-2 gap-2"
          role="tablist"
          aria-label="Ransom workspace mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "text"}
            onClick={() => switchTab("text")}
            className={`border-x-[3px] border-t-[3px] border-black px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wide transition-colors sm:text-sm ${
              activeTab === "text"
                ? "bg-[#FAF5E8] text-[#0B0F0E]"
                : "bg-[#162621] text-[#9FB3A9] hover:text-[#FAF5E8]"
            }`}
          >
            Text Santa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "create"}
            onClick={() => switchTab("create")}
            className={`border-x-[3px] border-t-[3px] border-black px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wide transition-colors sm:text-sm ${
              activeTab === "create"
                ? "bg-[#FAF5E8] text-[#0B0F0E]"
                : "bg-[#162621] text-[#9FB3A9] hover:text-[#FAF5E8]"
            }`}
          >
            Create Ransom
          </button>
        </div>

        <div className="pixel-card -mt-[1px] p-5 sm:p-6">
          {activeTab === "text" ? (
            <BrowserTester
              smsHref={smsHref}
              linqNumber={linqNumber}
              linqLive={linqLive}
              onTurnComplete={() => void refreshLiveFeeds()}
            />
          ) : (
            <RansomForm onStakeRise={flashGoldEyes} />
          )}
        </div>
      </section>

      {/* 4. Santa's Live Wiretap (Last 5 Redacted Turns) */}
      <section className="pixel-panel mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
          <div>
            <h2 className="font-pixel text-lg font-bold uppercase text-[#FAF5E8]">
              Santa&apos;s Live Wiretap
            </h2>
            <p className="mt-0.5 text-xs text-[#9FB3A9]">
              Last 5 intercepted texts. Names, numbers, and secrets masked.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshLiveFeeds()}
            disabled={refreshing}
            className="pixel-btn bg-[#0B1411] px-2.5 py-1 font-pixel text-[10px] uppercase text-[#2EC4B6] hover:text-[#F2B705]"
          >
            {refreshing ? "Syncing..." : "Refresh"}
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-xs">
          {turns.length === 0 ? (
            <p className="pixel-inset p-4 text-[#9FB3A9]">
              Wiretap quiet. Text Santa above to drop the first line.
            </p>
          ) : (
            turns.slice(0, 5).map((t) => (
              <div
                key={t.id}
                className="border-2 border-black bg-[#FAF5E8] p-3 text-[#0B0F0E] shadow-[3px_3px_0_#000]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border border-black px-1.5 py-0.5 font-pixel text-[9px] font-bold uppercase ${
                        t.action === "FAIL"
                          ? "bg-[#D9383A] text-[#FAF5E8]"
                          : t.action === "PROOF"
                          ? "bg-[#2EC4B6] text-[#0B0F0E]"
                          : "bg-[#F2B705] text-[#0B0F0E]"
                      }`}
                    >
                      {actionBadgeLabel(t.action)}
                    </span>
                    <span className="text-[#4A5550]">
                      {t.channel === "linq" ? "iMessage" : "Web Chat"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {t.ransomId && (
                      <Link
                        href={`/ransom/${t.ransomId}`}
                        className="font-pixel text-[10px] font-bold text-[#D9383A] underline underline-offset-2 hover:text-[#0B0F0E]"
                      >
                        Case {t.ransomId}
                      </Link>
                    )}
                    <span className="text-[10px] text-[#4A5550]">
                      {formatShortTime(t.timestamp)}
                    </span>
                  </div>
                </div>
                <p className="mt-2 truncate font-medium text-[#0B0F0E]">
                  <span className="font-pixel text-[10px] text-[#4A5550]">
                    CALLER:{" "}
                  </span>
                  {t.inbound}
                </p>
                <p className="mt-1 line-clamp-2 text-[#4A5550]">
                  <span className="font-pixel text-[10px] text-[#D9383A]">
                    SANTA:{" "}
                  </span>
                  {t.outbound}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 5. Wall of Shame */}
      <WallOfShame ransoms={ransoms} />
    </main>
  );
}
