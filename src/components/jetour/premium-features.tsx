"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BLUR_DATA_URL } from "@/lib/image";
import { useDragSwipe } from "@/hooks/use-drag";
import { cyclicOffset, slideJumped } from "@/lib/slider";

export type PremiumFeature = {
  id: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  objectPosition?: string;
};

const AUTOPLAY_MS = 6000;

export function PremiumFeatures({
  id = "interior",
  eyebrow,
  title,
  subtitle,
  features,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  features: PremiumFeature[];
}) {
  const total = features.length;
  const ring = total === 2 ? [...features, ...features] : features;
  const size = ring.length;
  const [nav, setNav] = useState({ active: 0, from: 0 });
  const { active, from } = nav;
  const current = active % total;
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const headingId = useId();

  const step = useCallback(
    (delta: number) =>
      setNav((s) => ({ active: (s.active + delta + size) % size, from: s.active })),
    [size]
  );
  const goTo = useCallback((k: number) => setNav((s) => ({ active: k, from: s.active })), []);
  const pick = (i: number) => goTo((active + ((i - current + total) % total)) % size);
  const next = useCallback(() => step(1), [step]);
  const prev = useCallback(() => step(-1), [step]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduce || paused || total <= 1) return;
    const t = window.setInterval(next, AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [reduce, paused, total, next, active]);

  const [dragDx, setDragDx] = useState(0);
  const dragging = dragDx !== 0;

  const swipe = useDragSwipe({
    onNext: next,
    onPrev: prev,
    threshold: 48,
    onStart: () => setPaused(true),
    onEnd: () => setPaused(false),
    onMove: setDragDx,
  });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      prev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      next();
    }
  };

  if (total === 0) return null;

  return (
    <section
      id={id}
      className="x50pf scroll-mt-16"
      aria-labelledby={headingId}
    >
      <div className="x50pf__head">
        {eyebrow && <p className="x50pf__kicker">{eyebrow}</p>}
        <h2 id={headingId} className="x50pf__title">
          {title}
        </h2>
        {subtitle && <p className="x50pf__lead">{subtitle}</p>}
      </div>

      <div
        className="x50pf__carousel"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div
          className={`x50pf__stage ${total > 1 ? swipe.className : ""}`}
          style={
            total > 1
              ? ({ ...swipe.style, "--pf-drag": `${dragDx}px` } as React.CSSProperties)
              : undefined
          }
          {...(total > 1 ? swipe.handlers : {})}
          onKeyDown={onKeyDown}
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label={title}
        >
          {ring.map((f, k) => {
            const off = cyclicOffset(k, active, size);
            const isActive = off === 0;
            const isNeighbour = Math.abs(off) === 1;
            const jumped = slideJumped(k, from, active, size);

            return (
              <div
                key={k < total ? f.id : `${f.id}-ring`}
                className={`x50pf__slide${isActive ? " is-active" : ""}${
                  isNeighbour ? " is-near" : ""
                }`}
                style={
                  {
                    "--pf-offset": off,
                    ...(jumped || dragging ? { transition: "none" } : null),
                  } as React.CSSProperties
                }
                aria-hidden={!isActive}
                onClick={isNeighbour ? () => goTo(k) : undefined}
                role="group"
                aria-roledescription="slide"
                aria-label={`${String((k % total) + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`}
              >
                <div className="x50pf__media">
                  <Image
                    src={f.image}
                    alt={f.alt}
                    fill
                    sizes="(max-width: 639px) 88vw, (max-width: 1023px) 79vw, (max-width: 1279px) 70vw, min(63vw, 1050px)"
                    placeholder="blur"
                    blurDataURL={BLUR_DATA_URL}
                    priority={k === 0}
                    loading={k > 0 ? "lazy" : undefined}
                    draggable={false}
                    style={f.objectPosition ? { objectPosition: f.objectPosition } : undefined}
                    className="x50pf__img"
                  />
                  <div className="x50pf__scrim" aria-hidden />
                </div>

                <div className="x50pf__copy">
                  <h3 className="x50pf__feature-title">{f.title}</h3>
                  {f.description && <p className="x50pf__text">{f.description}</p>}
                </div>
              </div>
            );
          })}

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Өмнөх онцлог"
                className="x50pf__nav x50pf__nav--prev"
              >
                <ChevronLeft strokeWidth={1.5} aria-hidden />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Дараагийн онцлог"
                className="x50pf__nav x50pf__nav--next"
              >
                <ChevronRight strokeWidth={1.5} aria-hidden />
              </button>
            </>
          )}
        </div>

        {total > 1 && (
          <div className="x50pf__foot">
            <p className="x50pf__counter" aria-live="polite">
              {String(current + 1).padStart(2, "0")}
              <em>/</em>
              {String(total).padStart(2, "0")}
            </p>
            <div className="x50pf__progress">
              {features.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => pick(i)}
                  aria-label={f.title}
                  aria-current={i === current}
                  className="x50pf__seg"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
