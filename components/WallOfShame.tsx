"use client";

import Link from "next/link";
import { useState } from "react";
import { playClick } from "@/lib/sfx";
import type { PublicRansomCase, RansomStatus } from "@/lib/types";
import { IconSkull } from "./PixelIcons";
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
    <section className="noir-card p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 border-b-2 border-[#26355e] pb-3.5 sm:flex-row sm:items-end">
        <div>
          <h2 className="inline-flex items-center gap-2 font-pixel text-[16px] font-bold uppercase text-[#fbbf24]">
            <IconSkull size={18} />
            Wall of Shame &amp; Nice List
          </h2>
          <p className="mt-1 font-mono text-[13px] text-[#cbd5e1]">
            Inspect photo proof, unsealed secrets, or Rudolph&apos;s diss tape.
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
                className={`pixel-btn px-2.5 py-1.5 font-mono text-[12px] font-bold uppercase ${
                  filter === opt
                    ? "bg-[#38bdf8] text-[#040710]"
                    : "bg-[#070b17] text-[#cbd5e1] hover:text-[#f8fafc]"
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
          <p className="noir-inset p-4 font-mono text-[13px] text-[#cbd5e1]">
            No cases under {filter} yet.
          </p>
        ) : (
          filtered.map((item) => (
            <Link
              key={item.id}
              href={`/ransom/${item.id}`}
              className="noir-card-raised group block p-4 transition-colors hover:border-[#38bdf8]"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#cbd5e1]">
                    <span className="font-pixel text-[12px] font-bold text-[#fbbf24]">
                      {item.id}
                    </span>
                    <span className="text-[#3b4d82]">·</span>
                    <span className="font-bold uppercase text-[#38bdf8]">
                      {item.heatLevel}
                    </span>
                    <span className="text-[#3b4d82]">·</span>
                    <span>
                      Witness: {item.friendName}
                      {item.witnessVerified ? " (Live)" : ""}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[14px] font-bold text-[#f8fafc] group-hover:text-[#38bdf8]">
                    {item.goal}
                  </p>
                  <p className="mt-1.5 font-mono text-[13px] leading-[1.5] text-[#cbd5e1]">
                    {item.status === "LEAKED" ? (
                      <>
                        <span className="font-bold uppercase text-[#f43f5e]">
                          LEAKED:{" "}
                        </span>
                        &ldquo;{item.confession}&rdquo;
                      </>
                    ) : item.status === "CLEARED" ? (
                      <>
                        <span className="font-bold uppercase text-[#34d399]">
                          CLEARED:{" "}
                        </span>
                        {item.proofResult?.observed ||
                          item.proofCaption ||
                          "Photo proof verified on time."}
                      </>
                    ) : (
                      <span className="font-bold uppercase text-[#fbbf24]">
                        SECRET SEALED · CLOCK TICKING
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <StatusStamp status={item.status} size="sm" />
                  <span className="font-mono text-[13px] font-bold text-[#38bdf8] group-hover:text-[#fbbf24]">
                    -&gt;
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
