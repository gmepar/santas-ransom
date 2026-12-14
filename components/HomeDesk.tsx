"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { PublicRansomCase, RedactedTurn, StoreCounts } from "@/lib/types";
import { BrowserTester } from "./BrowserTester";
import { RansomForm } from "./RansomForm";
import { StatusStamp } from "./StatusStamp";

interface HomeDeskProps {
  initialRansoms: PublicRansomCase[];
  initialTurns: RedactedTurn[];
  initialCounts: StoreCounts;
  smsHref: string;
  linqNumber: string;
  linqLive: boolean;
}

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toISOString().slice(11, 16) + "Z";
  } catch {
    return "";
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
  const [ransoms, setRansoms] = useState<PublicRansomCase[]>(initialRansoms);
  const [turns, setTurns] = useState<RedactedTurn[]>(initialTurns);
  const [counts, setCounts] = useState<StoreCounts>(initialCounts);
  const [refreshing, setRefreshing] = useState(false);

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

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="border-b-2 border-[#141413] pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#57534E]">
              NORTH POLE ESCROW LEDGER · NO SIGN-IN
            </p>
            <h1 className="mt-1 font-serif text-4xl font-bold tracking-tight sm:text-5xl">
              Santa&apos;s Ransom
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border border-[#141413] bg-[#FAF8F3] px-3.5 py-2 font-mono text-xs">
            <div>
              <span className="text-[#57534E]">UNIQUE SENDERS </span>
              <strong className="text-sm">{counts.uniqueSenders}</strong>
            </div>
            <span className="text-[#C8C1B4]" aria-hidden="true">
              |
            </span>
            <div>
              <span className="text-[#57534E]">PAGE VISITS </span>
              <strong className="text-sm">{counts.visits}</strong>
            </div>
            <span className="text-[#C8C1B4]" aria-hidden="true">
              |
            </span>
            <Link
              href="/api/health"
              className="underline underline-offset-4 hover:text-[#B81D13]"
            >
              HEALTH 200
            </Link>
          </div>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <RansomForm />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-6">
          <BrowserTester
            smsHref={smsHref}
            linqNumber={linqNumber}
            linqLive={linqLive}
            onTurnComplete={() => void refreshLiveFeeds()}
          />

          <section className="paper-sheet p-5">
            <div className="flex items-center justify-between border-b border-[#141413] pb-2.5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
                  GET /API/TURNS · PII REDACTED
                </p>
                <h2 className="font-serif text-xl font-semibold">
                  Last 5 Redacted Messages
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void refreshLiveFeeds()}
                disabled={refreshing}
                className="border border-[#141413] px-2.5 py-1 font-mono text-[11px] uppercase hover:bg-[#141413] hover:text-[#FAF8F3] disabled:opacity-40"
              >
                {refreshing ? "..." : "Refresh"}
              </button>
            </div>

            <div className="mt-3 divide-y divide-dashed divide-[#8A8275] font-mono text-xs">
              {turns.length === 0 ? (
                <p className="py-4 text-[#57534E]">No turns recorded yet.</p>
              ) : (
                turns.slice(0, 5).map((t) => (
                  <div key={t.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E]">
                      <span>
                        [{t.channel.toUpperCase()}] {t.senderTag} · {t.action}
                      </span>
                      <div className="flex items-center gap-2">
                        {t.ransomId && (
                          <Link
                            href={`/ransom/${t.ransomId}`}
                            className="font-semibold text-[#141413] underline underline-offset-2 hover:text-[#B81D13]"
                          >
                            {t.ransomId}
                          </Link>
                        )}
                        <span>{formatShortTime(t.timestamp)}</span>
                      </div>
                    </div>
                    <p className="mt-1 truncate text-[#141413]">
                      <span className="text-[#57534E]">IN: </span>
                      {t.inbound}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[#57534E]">
                      <span>OUT: </span>
                      {t.outbound}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      <section className="mt-8 border-t-2 border-[#141413] pt-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57534E]">
              PUBLIC CASE LEDGER · CLICK ANY FILE
            </p>
            <h2 className="mt-0.5 font-serif text-3xl font-semibold tracking-tight">
              Wall of Shame
            </h2>
          </div>
          <span className="font-mono text-xs text-[#57534E]">
            {ransoms.length} CASES ON FILE
          </span>
        </div>

        <div className="mt-4 divide-y divide-[#141413] border border-[#141413] bg-[#FAF8F3]">
          {ransoms.map((item) => (
            <Link
              key={item.id}
              href={`/ransom/${item.id}`}
              className="group block p-4 transition-colors hover:bg-[#EFE9DC] sm:p-5"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-[#57534E]">
                    <span className="font-semibold text-[#141413]">
                      {item.id}
                    </span>
                    <span>·</span>
                    <span>{item.stakeSol} SOL</span>
                    <span>·</span>
                    <span>
                      FRIEND: {item.friendName} ({item.friendPhoneMasked})
                    </span>
                  </div>
                  <p className="mt-1 font-serif text-xl font-semibold tracking-tight group-hover:underline">
                    {item.goal}
                  </p>
                  <p className="mt-1 text-sm text-[#57534E]">
                    {item.status === "LEAKED" ? (
                      <>
                        <span className="font-mono text-[11px] uppercase text-[#B81D13]">
                          UNSEALED:{" "}
                        </span>
                        &ldquo;{item.confession}&rdquo;
                      </>
                    ) : item.status === "CLEARED" ? (
                      <>
                        <span className="font-mono text-[11px] uppercase text-[#14532D]">
                          REFUNDED:{" "}
                        </span>
                        {item.proofCaption || "Photo proof cleared before zero."}
                      </>
                    ) : (
                      <span className="font-mono text-xs">
                        CONFESSION SEALED · CLOCK RUNNING
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <StatusStamp status={item.status} size="md" />
                  <span className="font-mono text-xs uppercase tracking-[0.1em] text-[#141413] group-hover:text-[#B81D13]">
                    Open -&gt;
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
