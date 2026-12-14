"use client";

import Link from "next/link";
import { useState } from "react";
import { playClick } from "@/lib/sfx";
import type { PublicRansomCase, RansomStatus } from "@/lib/types";
import { StatusStamp } from "./StatusStamp";

interface WallOfShameProps {
  ransoms: PublicRansomCase[];
}

type FilterOption = "ALL" | RansomStatus;

export function WallOfShame({ ransoms }: WallOfShameProps) {
  const [filter, setFilter] = useState<FilterOption>("ALL");

  const filtered =
    filter === "ALL" ? ransoms : ransoms.filter((r) => r.status === filter);

  const counts = {
    ALL: ransoms.length,
    LEAKED: ransoms.filter((r) => r.status === "LEAKED").length,
    CLEARED: ransoms.filter((r) => r.status === "CLEARED").length,
    LOCKED: ransoms.filter((r) => r.status === "LOCKED").length,
  };

  return (
    <section className="pixel-panel mt-6 p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b-2 border-black pb-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-pixel text-xl font-bold uppercase text-[#FAF5E8]">
            Wall of Shame
          </h2>
          <p className="mt-0.5 text-xs text-[#9FB3A9]">
            Click any case to inspect the evidence, payout, or diss track.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "LEAKED", "CLEARED", "LOCKED"] as FilterOption[]).map(
            (opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  playClick();
                  setFilter(opt);
                }}
                className={`pixel-btn px-2 py-1 font-pixel text-[9px] font-bold uppercase ${
                  filter === opt
                    ? "bg-[#F2B705] text-[#0B0F0E]"
                    : "bg-[#0B1411] text-[#9FB3A9] hover:text-[#FAF5E8]"
                }`}
              >
                {opt} ({counts[opt]})
              </button>
            )
          )}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {filtered.length === 0 ? (
          <p className="pixel-inset p-4 text-xs text-[#9FB3A9]">
            No cases under {filter} right now.
          </p>
        ) : (
          filtered.map((item) => (
            <Link
              key={item.id}
              href={`/ransom/${item.id}`}
              className="group block border-2 border-black bg-[#FAF5E8] p-4 text-[#0B0F0E] shadow-[3px_3px_0_#000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#000]"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="tabular-mono flex flex-wrap items-center gap-2 text-[11px] text-[#4A5550]">
                    <span className="font-pixel text-[10px] font-bold text-[#0B0F0E]">
                      {item.id}
                    </span>
                    <span>·</span>
                    <span className="font-bold text-[#0B0F0E]">
                      {item.stakeSol} SOL
                    </span>
                    <span>·</span>
                    <span>
                      Friend: {item.friendName} ({item.friendPhoneMasked})
                    </span>
                  </div>
                  <p className="mt-1 text-base font-bold tracking-tight text-[#0B0F0E] group-hover:text-[#D9383A]">
                    {item.goal}
                  </p>
                  <p className="mt-1 text-xs text-[#4A5550]">
                    {item.status === "LEAKED" ? (
                      <>
                        <span className="font-pixel text-[9px] font-bold uppercase text-[#D9383A]">
                          LEAKED:{" "}
                        </span>
                        &ldquo;{item.confession}&rdquo;
                      </>
                    ) : item.status === "CLEARED" ? (
                      <>
                        <span className="font-pixel text-[9px] font-bold uppercase text-[#147A70]">
                          CLEARED:{" "}
                        </span>
                        {item.proofCaption || "Photo proof accepted on time."}
                      </>
                    ) : (
                      <span className="font-pixel text-[9px] uppercase text-[#8A6200]">
                        SECRET SEALED · CLOCK TICKING
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <StatusStamp status={item.status} size="md" />
                  <span className="font-pixel text-[10px] font-bold uppercase text-[#0B0F0E] group-hover:text-[#D9383A]">
                    OPEN -&gt;
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </section>
  );
}
