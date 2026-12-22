"use client";

import { useEffect, useRef, type RefObject } from "react";
import { scrollProgress, type ScrollRange } from "@/lib/scroll-progress";

export function useScrollProgress(
  target: RefObject<HTMLElement | null>,
  range: ScrollRange,
  apply: (progress: number) => void,
  enabled = true,
) {
  const latest = useRef(apply);
  useEffect(() => {
    latest.current = apply;
  });

  useEffect(() => {
    const el = target.current;
    if (!el || !enabled) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      latest.current(scrollProgress(range, top, height, window.innerHeight));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, [target, range, enabled]);
}
