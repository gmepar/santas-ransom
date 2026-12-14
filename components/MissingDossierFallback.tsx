"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { CachedClientCase } from "@/lib/clientCache";
import type { PublicRansomCase } from "@/lib/types";
import { DossierClient } from "./DossierClient";
import { PixelSanta } from "./PixelSanta";
import { StatusStamp } from "./StatusStamp";

interface MissingDossierFallbackProps {
  id: string;
  seededRansoms: PublicRansomCase[];
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function MissingDossierFallback({
  id,
  seededRansoms,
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
      return parsed?.ransom?.id ? parsed : null;
    } catch {
      return null;
    }
  }, [rawCached]);

  if (cached) {
    return (
      <DossierClient
        initialRansom={cached.ransom}
        cachedConfession={cached.rawConfession}
      />
    );
  }

  return (
    <main className="relative z-10 mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="pixel-panel p-6 sm:p-8">
        <PixelSanta
          mood="watching"
          compact
          defaultLine={`Case ${id} vanished in a server cold start. File a fresh pact or inspect one of the active files below.`}
        />

        <div className="mt-5 flex flex-wrap gap-2 border-t-2 border-black pt-4">
          <Link
            href="/"
            className="pixel-btn bg-[#F2B705] px-4 py-2.5 font-pixel text-xs font-bold uppercase text-[#0B0F0E]"
          >
            Back to Santa&apos;s Ransom
          </Link>
        </div>

        {seededRansoms.length > 0 && (
          <div className="mt-6">
            <p className="font-pixel text-[10px] uppercase text-[#9FB3A9]">
              Live Demo Cases
            </p>
            <div className="mt-3 space-y-2.5">
              {seededRansoms.map((item) => (
                <Link
                  key={item.id}
                  href={`/ransom/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-[#FAF5E8] p-3.5 text-[#0B0F0E] shadow-[3px_3px_0_#000] hover:-translate-x-0.5 hover:-translate-y-0.5"
                >
                  <div>
                    <p className="tabular-mono text-[11px] text-[#4A5550]">
                      {item.id} · {item.stakeSol} SOL
                    </p>
                    <p className="text-sm font-bold">{item.goal}</p>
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
