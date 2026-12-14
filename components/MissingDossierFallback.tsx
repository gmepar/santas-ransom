"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { CachedClientCase } from "@/lib/clientCache";
import type { PublicRansomCase } from "@/lib/types";
import { DossierClient } from "./DossierClient";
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
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="paper-sheet p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#B81D13]">
          CASE ARCHIVE NOTICE · {id}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight">
          Dossier Not in Active Memory
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Case <span className="font-mono text-[#141413]">{id}</span> was either
          never filed or expired during a serverless cold start. File a new
          ransom or inspect a live case below.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/"
            className="border border-[#141413] bg-[#141413] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] hover:bg-[#B81D13]"
          >
            File a New Ransom
          </Link>
        </div>

        {seededRansoms.length > 0 && (
          <div className="mt-6 border-t border-dashed border-[#8A8275] pt-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
              AVAILABLE DEMO FILES
            </p>
            <div className="mt-3 divide-y divide-[#141413] border border-[#141413] bg-[#F3EFE6]">
              {seededRansoms.map((item) => (
                <Link
                  key={item.id}
                  href={`/ransom/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-[#EFE9DC]"
                >
                  <div>
                    <p className="font-mono text-xs text-[#57534E]">
                      {item.id} · {item.stakeSol} SOL
                    </p>
                    <p className="font-serif text-lg font-semibold">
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
