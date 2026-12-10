"use client";

import { useEffect, useRef, useState } from "react";
import { createPano, type Pano } from "./pano";
import { ViewerLoading } from "./viewer-loading";
import type { InteriorPano } from "@/lib/model-interior";

/**
 * Салоны 360° панорам — `Spin360`-ийн «Салон» таб.
 *
 * Анх нээхэд л зураг татна. Тайзны хэмжээнээс хамааран гурван хэмжээний
 * аль нэгийг сонгоно: утас/жижиг тайз → 2048, ердийн → 4096, том дэлгэц +
 * хулгана + ≥8192 текстур → эх хэмжээ.
 */
export function CabinPano({ pano: files, alt, active }: { pano: InteriorPano; alt: string; active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pano = useRef<Pano | null>(null);
  const [ready, setReady] = useState(false);
  const [percent, setPercent] = useState(1);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [hinted, setHinted] = useState(false);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const view = createPano(cv, {
      onReady: () => { setReady(true); setPercent(100); },
      onProgress: setPercent,
      onError: () => setError(true),
      onDrag: () => setHinted(true),
      reduced,
    });
    pano.current = view;
    const fit = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      view.resize();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const small = Math.max(cv.width, cv.height) <= 900 || !!connection?.saveData || view.maxTextureSize < 4096;
    const large = !small && !!files.large && cv.clientWidth >= 1200 &&
      window.matchMedia("(pointer: fine)").matches && view.maxTextureSize >= 8192;
    view.load(small ? files.small : large ? files.large! : files.base);
    return () => { ro.disconnect(); view.destroy(); pano.current = null; };
  }, [files, retry]);

  // Таб буцаж нээгдэхэд далд байсан canvas хэмжээгээ дахин авна.
  useEffect(() => { if (active) pano.current?.resize(); }, [active]);

  return <>
    <canvas ref={canvasRef} className={`spin__cabin-canvas ${ready ? "is-ready" : ""}`} role="img" aria-label={alt} />
    {!ready && <ViewerLoading percent={percent} error={error} onRetry={() => { setError(false); setPercent(1); setReady(false); setRetry(n => n + 1); }} />}
    {ready && !hinted && <p className="spin__hint spin__hint--cabin" aria-hidden><span className="spin__hint-glyph">↻</span>360° ЭРГҮҮЛЖ ХАРАХ</p>}
  </>;
}
