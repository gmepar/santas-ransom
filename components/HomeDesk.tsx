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

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* LEFT RAIL: Santa's Desk + Forbidden Controls */}
        <aside className="space-y-4 lg:col-span-3">
          <section className="noir-card p-4">
            <div className="flex items-center justify-between border-b border-[#8C6239]/50 pb-2">
              <h2 className="font-pixel text-xs font-bold uppercase text-[#F5B841]">
                Santa&apos;s Desk
              </h2>
              <span className="font-pixel text-[9px] uppercase text-[#4CD4A9]">
                NO SIGN-IN
              </span>
            </div>

            <div className="mt-3">
              <PixelSanta
                mood="cool"
                layout="rail"
                showBribe
                goldEyes={goldEyes}
                defaultLine="Risk your best secret that you'll actually finish. Spoiler: you won't."
              />
            </div>

            <ol className="mt-4 space-y-1.5 border-t border-dashed border-[#8C6239]/50 pt-3 text-[11px] text-[#F7EAD7]">
              <li className="flex items-center gap-2">
                <span className="bg-[#D9383A] px-1.5 py-0.5 font-pixel text-[9px] font-bold">
                  01
                </span>
                <span>Risk a promise + secret</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="bg-[#F2A93B] px-1.5 py-0.5 font-pixel text-[9px] font-bold text-[#130C08]">
                  02
                </span>
                <span>Text real photo proof</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="bg-[#4CD4A9] px-1.5 py-0.5 font-pixel text-[9px] font-bold text-[#130C08]">
                  03
                </span>
                <span>Pass AI check or get roasted</span>
              </li>
            </ol>
          </section>

          <section className="noir-card p-4">
            <SoundboardStrip variant="grid" />

            <div className="mt-4 border-t border-dashed border-[#8C6239]/50 pt-3">
              <p className="font-pixel text-[10px] font-bold uppercase text-[#D9A05B]">
                Quick Case Files
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {ransoms.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    href={`/ransom/${item.id}`}
                    className="pixel-btn block bg-[#100906] px-1.5 py-1.5 text-center font-pixel text-[9px] font-bold uppercase text-[#F7EAD7] hover:bg-[#261912] hover:text-[#F5B841]"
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
                className={`border-x-2 border-t-2 px-4 py-2.5 font-pixel text-xs font-bold uppercase tracking-wide transition-colors ${
                  activeTab === "text"
                    ? "border-[#D9A05B] bg-[#1E140E] text-[#F5B841]"
                    : "border-[#5A3C22] bg-[#100906] text-[#B8A38C] hover:text-[#F7EAD7]"
                }`}
              >
                TEXT SANTA
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "create"}
                onClick={() => switchTab("create")}
                className={`border-x-2 border-t-2 px-4 py-2.5 font-pixel text-xs font-bold uppercase tracking-wide transition-colors ${
                  activeTab === "create"
                    ? "border-[#D9A05B] bg-[#1E140E] text-[#F5B841]"
                    : "border-[#5A3C22] bg-[#100906] text-[#B8A38C] hover:text-[#F7EAD7]"
                }`}
              >
                MAKE A DEAL
              </button>
            </div>

            <div className="noir-card -mt-[1px] p-4 sm:p-5">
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
            <div className="flex items-center justify-between border-b border-[#8C6239]/50 pb-2">
              <h2 className="font-pixel text-xs font-bold uppercase text-[#D9383A]">
                Rudolph the Snitch
              </h2>
              <span className="font-pixel text-[9px] uppercase text-[#F5B841]">
                DISS LAB
              </span>
            </div>

            <div className="mt-3">
              <PixelRudolph
                mood={rudolphAlert ? "hyped" : "snitch"}
                alertActive={rudolphAlert}
                alertLine={rudolphAlertLine}
              />
            </div>
          </section>

          <section className="noir-card p-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#8C6239]/50 pb-2">
              <div>
                <h2 className="font-pixel text-xs font-bold uppercase text-[#F5B841]">
                  Rudolph&apos;s Wiretap
                </h2>
                <p className="mt-0.5 text-[10px] text-[#B8A38C]">
                  Last 5 texts · all PII redacted
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshLiveFeeds()}
                disabled={refreshing}
                className="pixel-btn bg-[#261912] px-2 py-1 font-pixel text-[9px] uppercase text-[#4CD4A9] hover:text-[#F5B841]"
              >
                {refreshing ? "..." : "Sync"}
              </button>
            </div>

            <div className="mt-3 space-y-2 text-[11px]">
              {turns.length === 0 ? (
                <p className="noir-inset p-3 text-[#B8A38C]">
                  Wiretap quiet. Dare to text Santa.
                </p>
              ) : (
                turns.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="noir-card-raised p-2.5 text-[#F7EAD7]"
                  >
                    <div className="flex items-center justify-between gap-1 text-[9px]">
                      <span
                        className={`border border-black px-1.5 py-0.5 font-pixel font-bold uppercase ${
                          t.action === "FAIL"
                            ? "bg-[#D9383A] text-[#F7EAD7]"
                            : t.action === "PROOF"
                            ? "bg-[#4CD4A9] text-[#130C08]"
                            : "bg-[#F2A93B] text-[#130C08]"
                        }`}
                      >
                        {actionBadgeLabel(t.action)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {t.ransomId && (
                          <Link
                            href={`/ransom/${t.ransomId}`}
                            className="font-pixel font-bold text-[#F5B841] underline underline-offset-2 hover:text-[#F7EAD7]"
                          >
                            {t.ransomId}
                          </Link>
                        )}
                        <span className="tabular-mono text-[#B8A38C]">
                          {formatShortTime(t.timestamp)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-1.5 truncate text-[#F7EAD7]">
                      <span className="font-pixel text-[9px] text-[#B8A38C]">
                        IN:{" "}
                      </span>
                      {t.inbound}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[#B8A38C]">
                      <span className="font-pixel text-[9px] text-[#D9A05B]">
                        OUT:{" "}
                      </span>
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
