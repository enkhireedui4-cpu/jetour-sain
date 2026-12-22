"use client";

import { useSyncExternalStore } from "react";
import { shouldAutoplay } from "@/lib/autoplay";

type Connection = { saveData?: boolean; effectiveType?: string };

let allowed = false;

function decide(): boolean | null {
  if (allowed) return true;
  if (document.readyState !== "complete") return null;
  const { connection } = navigator as Navigator & { connection?: Connection };
  const entries = [
    ...performance.getEntriesByType("navigation"),
    ...performance.getEntriesByType("resource"),
  ] as PerformanceResourceTiming[];
  allowed = shouldAutoplay({
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: connection?.saveData,
    effectiveType: connection?.effectiveType,
    transfers: entries.map((entry) => ({ bytes: entry.transferSize, ms: entry.responseEnd - entry.responseStart })),
  });
  return allowed;
}

function subscribe(notify: () => void) {
  window.addEventListener("load", notify);
  return () => window.removeEventListener("load", notify);
}

export function useAutoplay(): boolean | null {
  return useSyncExternalStore(subscribe, decide, () => null);
}
