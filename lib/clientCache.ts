import type { PublicRansomCase } from "./types";

const PREFIX = "sr_case_v1_";

export interface CachedClientCase {
  ransom: PublicRansomCase;
  rawConfession?: string;
}

export function saveClientRansom(
  ransom: PublicRansomCase,
  rawConfession?: string
): void {
  if (typeof window === "undefined") return;
  try {
    const key = `${PREFIX}${ransom.id.toUpperCase()}`;
    const prev = loadClientRansom(ransom.id);
    const payload: CachedClientCase = {
      ransom,
      rawConfession: rawConfession || prev?.rawConfession,
    };
    sessionStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // sessionStorage unavailable or full
  }
}

export function loadClientRansom(id: string): CachedClientCase | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${PREFIX}${id.trim().toUpperCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedClientCase;
    if (!parsed?.ransom?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}
