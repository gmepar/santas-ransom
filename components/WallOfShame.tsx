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
    <section className="noir-card p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-2.5 border-b border-[#8C6239]/50 pb-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-pixel text-base font-bold uppercase text-[#F5B841]">
            Wall of Shame &amp; Nice List
          </h2>
          <p className="mt-0.5 text-xs text-[#B8A38C]">
            Click any dossier to inspect photo proof, unsealed secrets, or
            Rudolph&apos;s diss tape.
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
                    ? "bg-[#F5B841] text-[#130C08]"
                    : "bg-[#100906] text-[#B8A38C] hover:text-[#F7EAD7]"
                }`}
              >
                {opt} ({counts[opt]})
              </button>
            )
          )}
        </div>
      </div>

      <div className="mt-3.5 space-y-2.5">
        {filtered.length === 0 ? (
          <p className="noir-inset p-4 text-xs text-[#B8A38C]">
            No cases under {filter} yet.
          </p>
        ) : (
          filtered.map((item) => (
            <Link
              key={item.id}
              href={`/ransom/${item.id}`}
              className="noir-card-raised group block p-3.5 transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[#F5B841]"
            >
              <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#B8A38C]">
                    <span className="font-pixel text-[10px] font-bold text-[#F5B841]">
                      {item.id}
                    </span>
                    <span>·</span>
                    <span className="font-pixel text-[9px] uppercase text-[#F7EAD7]">
                      {item.heatLevel}
                    </span>
                    <span>·</span>
                    <span>
                      Witness: {item.friendName}
                      {item.witnessVerified ? " (Live)" : ""}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold tracking-tight text-[#F7EAD7] group-hover:text-[#F5B841]">
                    {item.goal}
                  </p>
                  <p className="mt-1 text-xs text-[#B8A38C]">
                    {item.status === "LEAKED" ? (
                      <>
                        <span className="font-pixel text-[9px] font-bold uppercase text-[#D9383A]">
                          LEAKED:{" "}
                        </span>
                        &ldquo;{item.confession}&rdquo;
                      </>
                    ) : item.status === "CLEARED" ? (
                      <>
                        <span className="font-pixel text-[9px] font-bold uppercase text-[#4CD4A9]">
                          CLEARED:{" "}
                        </span>
                        {item.proofResult?.observed ||
                          item.proofCaption ||
                          "Photo proof verified on time."}
                      </>
                    ) : (
                      <span className="font-pixel text-[9px] uppercase text-[#F5B841]">
                        SECRET SEALED · CLOCK TICKING
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <StatusStamp status={item.status} size="sm" />
                  <span className="font-pixel text-[9px] font-bold uppercase text-[#D9A05B] group-hover:text-[#F5B841]">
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
