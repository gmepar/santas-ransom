"use client";

import Link from "next/link";
import { useState } from "react";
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
    <section className="mt-8 border-t-2 border-[#141413] pt-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57534E]">
            PUBLIC CASE LEDGER · CLICK ANY FILE
          </p>
          <h2 className="mt-0.5 font-serif text-3xl font-semibold tracking-tight">
            Wall of Shame
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
          {(["ALL", "LEAKED", "CLEARED", "LOCKED"] as FilterOption[]).map(
            (opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`border border-[#141413] px-2.5 py-1 uppercase transition-colors ${
                  filter === opt
                    ? "bg-[#141413] text-[#FAF8F3]"
                    : "bg-[#FAF8F3] text-[#141413] hover:bg-[#E7E0D2]"
                }`}
              >
                {opt} ({counts[opt]})
              </button>
            )
          )}
        </div>
      </div>

      <div className="mt-4 divide-y divide-[#141413] border border-[#141413] bg-[#FAF8F3]">
        {filtered.length === 0 ? (
          <p className="p-6 font-mono text-xs text-[#57534E]">
            No cases under {filter}.
          </p>
        ) : (
          filtered.map((item) => (
            <Link
              key={item.id}
              href={`/ransom/${item.id}`}
              className="group block p-4 transition-colors hover:bg-[#EFE9DC] sm:p-5"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#57534E]">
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
          ))
        )}
      </div>
    </section>
  );
}
