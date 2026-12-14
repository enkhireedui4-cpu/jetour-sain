"use client";

import { useLayoutEffect, useRef } from "react";
import { metricFrame, parseMetric } from "@/lib/count-anim";

export function MetricNumber({
  value,
  duration = 720,
  delay = 0,
}: {
  value: string;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const shownRef = useRef(value);
  const rafRef = useRef(0);
  const animRef = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const from = parseMetric(shownRef.current);
    const to = parseMetric(value);
    const prev = shownRef.current;
    shownRef.current = value;

    if (!el || !from || !to || from.n === to.n || prev === value) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return; // React аль хэдийн эцсийн утгыг бичсэн

    const dir = to.n > from.n ? 1 : -1;
    const t0 = performance.now();

    el.textContent = metricFrame(from, to, 0);

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0 - delay) / duration);
      el.textContent = p < 1 ? metricFrame(from, to, p) : value;
      rafRef.current = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    rafRef.current = requestAnimationFrame(tick);

    animRef.current = el.animate(
      [
        { transform: `translate3d(0, ${dir * 7}px, 0)`, opacity: 0.35 },
        { transform: "translate3d(0, 0, 0)", opacity: 1 },
      ],
      {
        duration: Math.round(duration * 0.86),
        delay,
        fill: "backwards",
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      }
    );

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      animRef.current?.cancel();
      animRef.current = null;
      if (el) el.textContent = value;
      shownRef.current = value;
    };
  }, [value, duration, delay]);

  return (
    <span ref={ref} className="mdlsel__metric-num">
      {value}
    </span>
  );
}
