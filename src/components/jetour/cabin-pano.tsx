"use client";

import { useEffect, useRef, useState } from "react";
import { createPano, type Pano } from "./pano";
import { ViewerLoading } from "./viewer-loading";
import type { InteriorPano, InteriorTrim } from "@/lib/model-interior";

/**
 * Салоны 360° панорам — `Spin360`-ийн «Салон» таб.
 *
 * Анх нээхэд л зураг татна. Тайзны хэмжээнээс хамааран гурван хэмжээний
 * аль нэгийг сонгоно: утас/жижиг тайз → 2048, ердийн → 4096, том дэлгэц +
 * хулгана + ≥8192 текстур → эх хэмжээ. Обивк солиход WebGL контекст, харах
 * чиглэл хэвээр — зөвхөн текстур солигдоно.
 */
export function CabinPano({ pano: data, alt, active, touchTilt = false }: {
  pano: InteriorPano;
  alt: string;
  active: boolean;
  touchTilt?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pano = useRef<Pano | null>(null);
  const [trim, setTrim] = useState(0);
  const [ready, setReady] = useState(false);
  const [percent, setPercent] = useState(1);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [hinted, setHinted] = useState(false);
  const trims = data.trims;
  const current = trims[trim] ?? trims[0];

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 767.98px)").matches;
    const view = createPano(cv, {
      onReady: () => { setReady(true); setPercent(100); },
      onProgress: setPercent,
      onError: () => setError(true),
      onDrag: () => setHinted(true),
      reduced,
      touchTilt,
      initialPitch: touchTilt && mobile ? -24 : undefined,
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
    return () => { ro.disconnect(); view.destroy(); pano.current = null; };
  }, [retry, touchTilt]);

  useEffect(() => {
    const cv = canvasRef.current, view = pano.current;
    if (!cv || !view || !current) return;
    setReady(false); setError(false); setPercent(1);
    view.load(textureFor(current, cv, view));
  }, [current, retry]);

  // Таб буцаж нээгдэхэд далд байсан canvas хэмжээгээ дахин авна.
  useEffect(() => { if (active) pano.current?.resize(); }, [active]);

  return <>
    <canvas ref={canvasRef} className={`spin__cabin-canvas ${ready ? "is-ready" : ""}`} role="img" aria-label={`${alt}${trims.length > 1 ? ` — ${current?.name}` : ""}`} />
    {!ready && <ViewerLoading percent={percent} error={error} onRetry={() => setRetry(n => n + 1)} />}
    {ready && !hinted && trims.length < 2 && <p className="spin__hint spin__hint--cabin" aria-hidden><span className="spin__hint-glyph">↻</span>360° ЭРГҮҮЛЖ ХАРАХ</p>}
    {trims.length > 1 && <div className="spin__trims">
      <div className="spin__swatches" role="group" aria-label="Салоны өнгө сонгох">
        {trims.map((t, i) => <button key={t.id} type="button" className="spin__swatch" aria-label={t.name} aria-pressed={i === trim}
          onClick={() => setTrim(i)}><span className="spin__chip" style={{ background: t.swatch }} /></button>)}
      </div>
      <p className="spin__colorname" aria-live="polite">{current?.name}</p>
    </div>}
  </>;
}

function textureFor(t: InteriorTrim, cv: HTMLCanvasElement, view: Pano) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const small = Math.max(cv.width, cv.height) <= 900 || !!connection?.saveData || view.maxTextureSize < 4096;
  const large = !small && !!t.large && cv.clientWidth >= 1200 &&
    window.matchMedia("(pointer: fine)").matches && view.maxTextureSize >= 8192;
  return small ? t.small : large ? t.large! : t.base;
}
