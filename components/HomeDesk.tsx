"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { playClick } from "@/lib/sfx";
import type {
  HeatLevel,
  PublicRansomCase,
  RedactedTurn,
  StoreCounts,
} from "@/lib/types";
import { BrowserTester } from "./BrowserTester";
import {
  IconCamera,
  IconMessage,
  IconPadlock,
  IconRadar,
  IconScroll,
  IconSkull,
  IconSpark,
} from "./PixelIcons";
import { PixelRudolph } from "./PixelRudolph";
import { PixelSanta } from "./PixelSanta";
import { RansomForm } from "./RansomForm";
import { SoundboardStrip } from "./SoundboardStrip";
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
    return new Date(iso).toISOString().slice(11, 16) + "Z";
  } catch {
    return "";
  }
}

function actionBadgeLabel(action: RedactedTurn["action"]): string {
  switch (action) {
    case "START":
      return "CHECK-IN";
    case "CREATE":
      return "SEALED";
    case "JOIN":
      return "WITNESS";
    case "PROOF":
      return "PROOF";
    case "FAIL":
      return "LEAKED";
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
  const [rudolphAlert, setRudolphAlert] = useState(false);
  const [rudolphAlertLine, setRudolphAlertLine] = useState<string | null>(null);

  const goldTimerRef = useRef<number | null>(null);
  const rudolphTimerRef = useRef<number | null>(null);

  const triggerSeverityHype = useCallback((level: HeatLevel) => {
    setGoldEyes(true);
    setRudolphAlert(true);
    setRudolphAlertLine(
      level === "NUCLEAR"
        ? "NUCLEAR confession? My studio mic is already peaking."
        : "Spicy secret locked. Go ahead and flake, I dare you."
    );
    if (goldTimerRef.current) window.clearTimeout(goldTimerRef.current);
    if (rudolphTimerRef.current) window.clearTimeout(rudolphTimerRef.current);
    goldTimerRef.current = window.setTimeout(() => setGoldEyes(false), 1100);
    rudolphTimerRef.current = window.setTimeout(
      () => setRudolphAlert(false),
      2600
    );
  }, []);

  const triggerFailHype = useCallback(() => {
    setRudolphAlert(true);
    setRudolphAlertLine("BUSTED! Diss tape dropped. Your secret is public.");
    if (rudolphTimerRef.current) window.clearTimeout(rudolphTimerRef.current);
    rudolphTimerRef.current = window.setTimeout(
      () => setRudolphAlert(false),
      3500
    );
  }, []);

  useEffect(() => {
    return () => {
      if (goldTimerRef.current) window.clearTimeout(goldTimerRef.current);
      if (rudolphTimerRef.current) window.clearTimeout(rudolphTimerRef.current);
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
    <main className="relative z-10 mx-auto max-w-[1440px] px-4 py-4">
      <StatusBar counts={counts} smsHref={smsHref} />

      {/* 3-Second Clarity Hero Pitch Strip */}
      <section className="noir-card mt-4 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 border-b-2 border-[#26355e] pb-4 lg:flex-row lg:items-end">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 border-2 border-[#040710] bg-[#070b17] px-2.5 py-1 font-mono text-[12px] font-bold uppercase text-[#38bdf8]">
              <IconSpark size={14} />
              DAILY DEADLINES + NEW YEAR&apos;S RESOLUTIONS
            </div>
            <h1 className="font-pixel text-[20px] font-bold leading-snug text-[#f8fafc] sm:text-[24px]">
              Keep Your Promise, or Santa Leaks Your Secret.
            </h1>
            <p className="max-w-3xl font-mono text-[14px] leading-[1.55] text-[#cbd5e1]">
              High-stakes accountability for daily deadlines and New Year&apos;s
              resolutions over real iMessage.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => switchTab("create")}
              className="pixel-btn inline-flex items-center gap-2 bg-[#fbbf24] px-4 py-2 font-pixel text-[12px] font-bold uppercase text-[#040710]"
            >
              <IconPadlock size={16} />
              STAKE A SECRET
            </button>
            <button
              type="button"
              onClick={() => switchTab("text")}
              className="pixel-btn inline-flex items-center gap-2 bg-[#192340] px-4 py-2 font-pixel text-[12px] font-bold uppercase text-[#38bdf8]"
            >
              <IconMessage size={16} />
              TRY LIVE CHAT
            </button>
          </div>
        </div>

        {/* 3-Step Visual Mini-Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="noir-card-raised p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#040710] bg-[#070b17]">
                <IconPadlock size={18} />
              </span>
              <h2 className="font-pixel text-[12px] font-bold uppercase text-[#fbbf24]">
                01. STAKE A SECRET
              </h2>
            </div>
            <p className="mt-2 font-mono text-[13px] leading-[1.5] text-[#f8fafc]">
              Lock a deadline or New Year&apos;s resolution + a real confession.
            </p>
          </div>

          <div className="noir-card-raised p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#040710] bg-[#070b17]">
                <IconCamera size={18} />
              </span>
              <h2 className="font-pixel text-[12px] font-bold uppercase text-[#38bdf8]">
                02. TEXT PHOTO PROOF
              </h2>
            </div>
            <p className="mt-2 font-mono text-[13px] leading-[1.5] text-[#f8fafc]">
              Send proof via iMessage. Gemini Vision checks if it is real.
            </p>
          </div>

          <div className="noir-card-raised p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#040710] bg-[#070b17]">
                <IconSkull size={18} />
              </span>
              <h2 className="font-pixel text-[12px] font-bold uppercase text-[#f43f5e]">
                03. PASS OR GET ROASTED
              </h2>
            </div>
            <p className="mt-2 font-mono text-[13px] leading-[1.5] text-[#f8fafc]">
              Flake out and expose a public dossier + custom AI diss track.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* LEFT RAIL: Santa's Desk + Forbidden Controls */}
        <aside className="space-y-4 lg:col-span-3">
          <section className="noir-card p-4">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#26355e] pb-2.5">
              <h2 className="font-pixel text-[12px] font-bold uppercase text-[#fbbf24]">
                Santa&apos;s Desk
              </h2>
              <span className="border-2 border-[#040710] bg-[#070b17] px-2 py-0.5 font-mono text-[12px] font-bold uppercase text-[#34d399]">
                NO SIGN-IN
              </span>
            </div>

            <div className="mt-3.5">
              <PixelSanta
                mood="cool"
                layout="rail"
                showBribe
                goldEyes={goldEyes}
                defaultLine="Risk your best secret that you'll actually finish. Spoiler: you won't."
              />
            </div>

            <div className="noir-inset mt-4 p-3 font-mono text-[13px] leading-[1.5] text-[#cbd5e1]">
              <p className="font-bold text-[#38bdf8]">ZERO WALLET NEEDED</p>
              <p className="mt-1">
                No sign-in. Stake a real secret for any deadline or New
                Year&apos;s resolution.
              </p>
            </div>
          </section>

          <section className="noir-card p-4">
            <SoundboardStrip variant="grid" />

            <div className="mt-4 border-t-2 border-dashed border-[#3b4d82] pt-3.5">
              <p className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#38bdf8]">
                <IconScroll size={16} />
                QUICK CASE FILES
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {ransoms.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={`/ransom/${item.id}`}
                    className="pixel-btn block bg-[#070b17] px-1.5 py-2 text-center font-mono text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#192340] hover:text-[#fbbf24]"
                  >
                    {item.id}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </aside>

        {/* CENTER STAGE: Tabbed Workspace + Wall of Shame */}
        <div className="space-y-4 lg:col-span-6">
          <section>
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
                className={`inline-flex items-center justify-center gap-2 border-x-2 border-t-2 px-4 py-3 font-pixel text-[12px] font-bold uppercase transition-colors ${
                  activeTab === "text"
                    ? "border-[#38bdf8] bg-[#121a2f] text-[#38bdf8]"
                    : "border-[#26355e] bg-[#070b17] text-[#cbd5e1] hover:text-[#f8fafc]"
                }`}
              >
                <IconMessage size={16} />
                TEXT SANTA
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "create"}
                onClick={() => switchTab("create")}
                className={`inline-flex items-center justify-center gap-2 border-x-2 border-t-2 px-4 py-3 font-pixel text-[12px] font-bold uppercase transition-colors ${
                  activeTab === "create"
                    ? "border-[#fbbf24] bg-[#121a2f] text-[#fbbf24]"
                    : "border-[#26355e] bg-[#070b17] text-[#cbd5e1] hover:text-[#f8fafc]"
                }`}
              >
                <IconScroll size={16} />
                MAKE A DEAL
              </button>
            </div>

            <div className="noir-card -mt-[2px] p-4 sm:p-5">
              {activeTab === "text" ? (
                <BrowserTester
                  smsHref={smsHref}
                  linqNumber={linqNumber}
                  linqLive={linqLive}
                  onTurnComplete={() => void refreshLiveFeeds()}
                  onFailOutcome={triggerFailHype}
                />
              ) : (
                <RansomForm
                  linqNumber={linqNumber}
                  onSeverityRise={triggerSeverityHype}
                  onCaseCreated={() => void refreshLiveFeeds()}
                />
              )}
            </div>
          </section>

          <WallOfShame ransoms={ransoms} />
        </div>

        {/* RIGHT RAIL: Rudolph the Snitch + Live Wiretap */}
        <aside className="space-y-4 lg:col-span-3">
          <section className="noir-card p-4">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#26355e] pb-2.5">
              <h2 className="font-pixel text-[12px] font-bold uppercase text-[#f43f5e]">
                Rudolph
              </h2>
              <span className="border-2 border-[#040710] bg-[#070b17] px-2 py-0.5 font-mono text-[12px] font-bold uppercase text-[#fbbf24]">
                DISS LAB
              </span>
            </div>

            <div className="mt-3.5">
              <PixelRudolph
                mood={rudolphAlert ? "hyped" : "snitch"}
                alertActive={rudolphAlert}
                alertLine={rudolphAlertLine}
              />
            </div>
          </section>

          <section className="noir-card p-4">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#26355e] pb-2.5">
              <div>
                <h2 className="inline-flex items-center gap-2 font-pixel text-[12px] font-bold uppercase text-[#38bdf8]">
                  <IconRadar size={16} />
                  LIVE WIRETAP
                </h2>
                <p className="mt-1 font-mono text-[12px] text-[#cbd5e1]">
                  Last 5 texts · PII redacted
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshLiveFeeds()}
                disabled={refreshing}
                className="pixel-btn bg-[#192340] px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase text-[#34d399] hover:text-[#fbbf24]"
              >
                {refreshing ? "..." : "Sync"}
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {turns.length === 0 ? (
                <p className="noir-inset p-3 font-mono text-[13px] text-[#cbd5e1]">
                  Wiretap quiet. Dare to text Santa.
                </p>
              ) : (
                turns.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="noir-card-raised p-3 text-[#f8fafc]"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`border-2 border-[#040710] px-2 py-0.5 font-mono text-[12px] font-bold uppercase ${
                          t.action === "FAIL"
                            ? "bg-[#e11d48] text-[#f8fafc]"
                            : t.action === "PROOF"
                            ? "bg-[#34d399] text-[#040710]"
                            : "bg-[#fbbf24] text-[#040710]"
                        }`}
                      >
                        {actionBadgeLabel(t.action)}
                      </span>
                      <div className="flex items-center gap-2 font-mono text-[12px]">
                        {t.ransomId && (
                          <Link
                            href={`/ransom/${t.ransomId}`}
                            className="font-bold text-[#38bdf8] underline underline-offset-2 hover:text-[#fbbf24]"
                          >
                            {t.ransomId}
                          </Link>
                        )}
                        <span className="tabular-mono text-[#cbd5e1]">
                          {formatShortTime(t.timestamp)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 truncate font-mono text-[13px] leading-[1.45] text-[#f8fafc]">
                      <span className="font-bold text-[#38bdf8]">IN: </span>
                      {t.inbound}
                    </p>
                    <p className="mt-1 line-clamp-2 font-mono text-[13px] leading-[1.45] text-[#cbd5e1]">
                      <span className="font-bold text-[#fbbf24]">OUT: </span>
                      {t.outbound}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
