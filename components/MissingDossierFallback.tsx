"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { CachedClientCase } from "@/lib/clientCache";
import type { PublicRansomCase, StoreCounts } from "@/lib/types";
import { DossierClient } from "./DossierClient";
import { PixelSanta } from "./PixelSanta";
import { StatusBar } from "./StatusBar";
import { StatusStamp } from "./StatusStamp";

interface MissingDossierFallbackProps {
  id: string;
  seededRansoms: PublicRansomCase[];
  initialCounts: StoreCounts;
  linqNumber: string;
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function MissingDossierFallback({
  id,
  seededRansoms,
  initialCounts,
  linqNumber,
}: MissingDossierFallbackProps) {
  const storageKey = `sr_case_v1_${id.trim().toUpperCase()}`;

  const rawCached = useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return sessionStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null
  );

  const cached = useMemo<CachedClientCase | null>(() => {
    if (!rawCached) return null;
    try {
      const parsed = JSON.parse(rawCached) as CachedClientCase;
      return parsed?.ransom?.id && parsed.ransom.heatLevel ? parsed : null;
    } catch {
      return null;
    }
  }, [rawCached]);

  if (cached) {
    return (
      <DossierClient
        initialRansom={cached.ransom}
        initialCounts={initialCounts}
        linqNumber={linqNumber}
        cachedConfession={cached.rawConfession}
      />
    );
  }

  return (
    <main className="relative z-10 mx-auto max-w-4xl px-4 py-4">
      <StatusBar counts={initialCounts} compactBackHref="/" />

      <div className="noir-card mt-4 p-6 sm:p-8">
        <PixelSanta
          mood="watching"
          compact
          defaultLine={`Case ${id} vanished in a server cold start. Sign a fresh pact or inspect one of the live files below.`}
        />

        <div className="mt-5 flex flex-wrap gap-2 border-t-2 border-[#26355e] pt-4">
          <Link
            href="/"
            className="pixel-btn bg-[#fbbf24] px-4 py-2.5 font-pixel text-[12px] font-bold uppercase text-[#040710]"
          >
            Back to North Pole HQ
          </Link>
        </div>

        {seededRansoms.length > 0 && (
          <div className="mt-6">
            <p className="font-pixel text-[12px] font-bold uppercase text-[#38bdf8]">
              Live Case Files
            </p>
            <div className="mt-3 space-y-2.5">
              {seededRansoms.map((item) => (
                <Link
                  key={item.id}
                  href={`/ransom/${item.id}`}
                  className="noir-card-raised flex flex-wrap items-center justify-between gap-3 p-4 hover:border-[#38bdf8]"
                >
                  <div>
                    <p className="font-mono text-[13px] text-[#cbd5e1]">
                      <span className="font-pixel text-[12px] font-bold text-[#fbbf24]">
                        {item.id}
                      </span>{" "}
                      · {item.heatLevel} HEAT
                    </p>
                    <p className="mt-1 font-mono text-[14px] font-bold text-[#f8fafc]">
                      {item.goal}
                    </p>
                  </div>
                  <StatusStamp status={item.status} size="sm" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
