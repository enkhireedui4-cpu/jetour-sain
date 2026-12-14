"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CmsCarModel } from "@/lib/cms";
import {
  compareModelDisplayOrder,
  modelSideImage,
  modelMetrics,
  hasModelSideImage,
} from "@/lib/model-media";
import { MetricNumber } from "@/components/jetour/metric-number";
import { useDragSwipe } from "@/hooks/use-drag";
import { WHEEL_ANCHORS, CAR_IMAGE_RATIO } from "@/lib/wheel-anchors";
import { arrowKeyNav } from "@/lib/slider";
import { modelWordmark } from "@/lib/model-wordmark";

type M = CmsCarModel;

const shortName = (m: M) => m.name.replace(/^JETOUR\s+/i, "");

const DURATION = 980;
const DURATION_SMALL = 1200;
const durationFor = (vw: number) => (vw < 640 ? DURATION_SMALL : DURATION);
const DURATION_REDUCED = 780;
const EASING = "cubic-bezier(0.5, 0.02, 0.55, 1)";

const exitDistance = (carWidth: number) =>
  Math.ceil(window.innerWidth / 2 + carWidth / 2) + 24;

const outKeyframes = (dir: 1 | -1, dist: number, from = 0): Keyframe[] => [
  { transform: `translate3d(${from}px, 0, 0)` },
  { transform: `translate3d(${-dir * dist}px, 0, 0)` },
];
const inKeyframes = (dir: 1 | -1, dist: number): Keyframe[] => [
  { transform: `translate3d(${dir * dist}px, 0, 0)` },
  { transform: "translate3d(0px, 0, 0)" },
];

const wheelSpinDeg = (dir: 1 | -1, dist: number, wheelPx: number) => {
  if (wheelPx <= 0) return 0;
  const turns = Math.max(1, Math.round(dist / (Math.PI * wheelPx)));
  return -dir * turns * 360;
};

const spinKeyframes = (deg: number, from = 0): Keyframe[] => [
  { transform: `translate(-50%, -50%) rotate(${from}deg)` },
  { transform: `translate(-50%, -50%) rotate(${deg}deg)` },
];

const rollDegFor = (dx: number, wheelPx: number) =>
  wheelPx > 0 ? (dx / (Math.PI * wheelPx)) * 360 : 0;

type Nav = { active: number; outgoing: number; dir: 1 | -1; from: number };

export function Models({ models: allModels }: { models: M[] }) {
  const models = allModels
    .filter(hasModelSideImage)
    .sort(compareModelDisplayOrder);

  const [nav, setNav] = useState<Nav>({ active: 0, outgoing: -1, dir: 1, from: 0 });
  const carRefs = useRef<(HTMLDivElement | null)[]>([]);
  const runningRef = useRef<Animation[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const activeRef = useRef(0);

  const total = models.length;
  const safeActive = Math.min(nav.active, Math.max(total - 1, 0));
  const busy = nav.outgoing !== -1;

  useEffect(() => {
    activeRef.current = safeActive;
  }, [safeActive]);

  const go = useCallback((to: number, dir: 1 | -1, from = 0) => {
    setNav((s) =>
      s.outgoing !== -1 || to === s.active ? s : { active: to, outgoing: s.active, dir, from }
    );
  }, []);

  const step = useCallback(
    (dir: 1 | -1, from = 0) =>
      setNav((s) =>
        s.outgoing !== -1
          ? s
          : {
              active: (s.active + dir + models.length) % models.length,
              outgoing: s.active,
              dir,
              from,
            }
      ),
    [models.length]
  );
  const next = useCallback(() => step(1), [step]);
  const prev = useCallback(() => step(-1), [step]);

  useLayoutEffect(() => {
    if (nav.outgoing === -1) return;

    const outEl = carRefs.current[nav.outgoing];
    const inEl = carRefs.current[nav.active];

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? DURATION_REDUCED : durationFor(window.innerWidth);
    const opts: KeyframeAnimationOptions = { duration, easing: EASING };
    const dist = exitDistance((inEl ?? outEl)?.getBoundingClientRect().width ?? 0);

    const spinOf = (el: HTMLDivElement | null, fromPx = 0) =>
      Array.from(el?.querySelectorAll<HTMLElement>(".mdlsel__wheel") ?? []).map((w) => {
        const wpx = w.getBoundingClientRect().width;
        return w.animate(
          spinKeyframes(wheelSpinDeg(nav.dir, dist, wpx), rollDegFor(fromPx, wpx)),
          opts
        );
      });

    const anims = [
      outEl?.animate(outKeyframes(nav.dir, dist, nav.from), opts),
      inEl?.animate(inKeyframes(nav.dir, dist), opts),
      ...spinOf(outEl, nav.from),
      ...spinOf(inEl),
    ].filter((a): a is Animation => Boolean(a));
    runningRef.current = anims;
    const done = Promise.allSettled(anims.map((a) => a.finished));

    let cancelled = false;
    const guard = window.setTimeout(() => {
      if (!cancelled) setNav((s) => (s.outgoing === -1 ? s : { ...s, outgoing: -1 }));
    }, duration + 120);

    done.then(() => {
      if (!cancelled) setNav((s) => (s.outgoing === -1 ? s : { ...s, outgoing: -1 }));
    });

    return () => {
      cancelled = true;
      window.clearTimeout(guard);
      runningRef.current.forEach((a) => a.cancel());
      runningRef.current = [];
    };
  }, [nav.active, nav.outgoing, nav.dir]);

  const revealedRef = useRef(false);

  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec || revealedRef.current) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      revealedRef.current = true;
      sec.dataset.revealed = "";
      return;
    }

    const stage = sec.querySelector<HTMLElement>(".mdlsel__stage") ?? sec;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || revealedRef.current) return;
        revealedRef.current = true;
        io.disconnect();
        sec.dataset.revealed = "";

        const el = carRefs.current[activeRef.current];
        if (!el) return;

        const dist = exitDistance(el.getBoundingClientRect().width);
        const opts: KeyframeAnimationOptions = { duration: 1180, easing: EASING };

        el.animate(inKeyframes(1, dist), opts);
        el.querySelectorAll<HTMLElement>(".mdlsel__wheel").forEach((w) => {
          const wpx = w.getBoundingClientRect().width;
          w.animate(spinKeyframes(wheelSpinDeg(1, dist, wpx)), opts);
        });
      },
      { threshold: 0.45 }
    );

    io.observe(stage);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    const el = rail?.querySelectorAll<HTMLElement>(".mdlsel__thumb")[safeActive];
    if (!rail || !el) return;

    const max = rail.scrollWidth - rail.clientWidth;
    if (max <= 0) return; // гүйх зайгүй (ширээний өргөн) — хөндөхгүй

    const w = el.offsetWidth;
    const perView = Math.max(1, Math.round(rail.clientWidth / w));
    const first = Math.max(
      0,
      Math.min(safeActive - Math.floor(perView / 2), models.length - perView)
    );
    const left = Math.min(first * w, max);
    if (Math.abs(left - rail.scrollLeft) < 2) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [safeActive, models.length]);

  const [dragDx, setDragDx] = useState(0);
  const dragging = dragDx !== 0;
  const [wheelPx, setWheelPx] = useState(0);

  const swipe = useDragSwipe({
    onNext: () => step(1, dragDx),
    onPrev: () => step(-1, dragDx),
    threshold: 56,
    onStart: () => {
      const w = carRefs.current[safeActive]?.querySelector<HTMLElement>(".mdlsel__wheel");
      setWheelPx(w?.getBoundingClientRect().width ?? 0);
    },
    onMove: setDragDx,
  });

  const pressRef = useRef({ x: 0, y: 0 });
  const onStagePressStart = (e: React.PointerEvent) => {
    pressRef.current = { x: e.clientX, y: e.clientY };
  };
  const cancelIfDragged = (e: React.MouseEvent) => {
    if (
      Math.abs(e.clientX - pressRef.current.x) > 8 ||
      Math.abs(e.clientY - pressRef.current.y) > 8
    )
      e.preventDefault();
  };

  const onKeyDown = arrowKeyNav({
    next,
    prev,
    first: () => go(0, -1),
    last: () => go(models.length - 1, 1),
  });

  if (total === 0) return null;

  const m = models[safeActive];
  const metrics = modelMetrics(m);

  return (
    <section
      id="models"
      ref={sectionRef}
      className="mdlsel scroll-mt-16"
      aria-label="JETOUR загварууд"
    >
      <div className="mdlsel__inner">
        <div className="sr-only" aria-live="polite">
          <h2>{shortName(m)}</h2>
          <p>{m.tagline}</p>
        </div>

        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="JETOUR загварын үзүүлэн"
          className={`mdlsel__stage ${total > 1 ? swipe.className : ""}`}
          style={total > 1 ? swipe.style : undefined}
          {...(total > 1 ? swipe.handlers : {})}
          onPointerDownCapture={onStagePressStart}
        >
          <div className="mdlsel__marks" aria-hidden>
            {models.map((mm, i) => {
              const wm = modelWordmark(mm.id);
              if (!wm) return null;
              const state = i === safeActive ? "in" : i === nav.outgoing ? "out" : undefined;
              return (
                <Image
                  key={mm.id}
                  src={wm.src}
                  alt=""
                  width={wm.w}
                  height={wm.h}
                  unoptimized
                  loading={state ? "eager" : "lazy"}
                  draggable={false}
                  className="mdlsel__mark"
                  data-state={state}
                  style={{ "--mark-ar": wm.ar, "--roof": wm.roof } as React.CSSProperties}
                />
              );
            })}
          </div>

          {models.map((mm, i) => {
            const isActive = i === safeActive;
            const near =
              i === 0 ||
              Math.abs(i - safeActive) <= 1 ||
              Math.abs(i - safeActive) === total - 1;
            const wheels = WHEEL_ANCHORS[mm.id];

            return (
              <div
                key={mm.id}
                ref={(el) => {
                  carRefs.current[i] = el;
                }}
                className="mdlsel__car"
                style={
                  {
                    transform: isActive
                      ? `translate3d(${dragDx}px, 0, 0)`
                      : "translate3d(calc(50vw + 100%), 0, 0)",
                    transition:
                      isActive && !busy && !dragging
                        ? "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)"
                        : "none",
                    ...(isActive && dragging
                      ? { "--roll": `${rollDegFor(dragDx, wheelPx)}deg` }
                      : null),
                  } as React.CSSProperties
                }
                aria-hidden={!isActive}
              >
                <div
                  className="mdlsel__carbox"
                  style={{ aspectRatio: String(CAR_IMAGE_RATIO[mm.id] ?? 2.9) }}
                >
                  {wheels && (
                    <span
                      className="mdlsel__ground"
                      style={
                        {
                          "--gx": `${(wheels.front.xPct + wheels.rear.xPct) / 2}%`,
                          "--gy": `${wheels.front.yPct + wheels.hPct / 2}%`,
                          "--gw": `${wheels.rear.xPct - wheels.front.xPct + wheels.wPct * 1.6}%`,
                          "--gh": `${wheels.hPct * 0.38}%`,
                        } as React.CSSProperties
                      }
                      aria-hidden
                    />
                  )}

                  {modelWordmark(mm.id) && (
                    <span
                      className="mdlsel__matte"
                      style={
                        { "--matte": `url(/models/${mm.id}/matte.webp)` } as React.CSSProperties
                      }
                      aria-hidden
                    />
                  )}

                  <Image
                    src={modelSideImage(mm)}
                    alt={`${mm.name} — хажуу талын үзэмж`}
                    fill
                    sizes="(max-width: 1200px) 90vw, 1080px"
                    loading={near ? "eager" : "lazy"}
                    draggable={false}
                    className="mdlsel__img"
                  />

                  {wheels &&
                    (["front", "rear"] as const).map((pos) => (
                      <span
                        key={pos}
                        className="mdlsel__wheel"
                        style={
                          {
                            "--wx": `${wheels[pos].xPct}%`,
                            "--wy": `${wheels[pos].yPct}%`,
                            "--ww": `${wheels.wPct}%`,
                            "--wh": `${wheels.hPct}%`,
                          } as React.CSSProperties
                        }
                        aria-hidden
                      >
                        <Image
                          src={wheels.image}
                          alt=""
                          fill
                          sizes="160px"
                          loading={near ? "eager" : "lazy"}
                          draggable={false}
                          className="mdlsel__img"
                        />
                      </span>
                    ))}

                  {isActive && (
                    <Link
                      href={`/models/${mm.id}`}
                      className="mdlsel__carlink"
                      aria-label={`${mm.name} — дэлгэрэнгүй үзэх`}
                      onClick={cancelIfDragged}
                      draggable={false}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {metrics.length > 0 && (
          <dl className="mdlsel__metrics">
            {metrics.map((s, i) => (
              <div key={s.label} className="mdlsel__metric">
                <dt className="mdlsel__metric-label">{s.label}</dt>
                <dd className="mdlsel__metric-value">
                  <MetricNumber value={s.value} delay={160 + i * 70} />
                  {s.unit && <span className="mdlsel__metric-unit">{s.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mdlsel__rail">
          <button
            type="button"
            onClick={prev}
            disabled={busy}
            aria-label="Өмнөх загвар"
            className="mdlsel__arrow"
          >
            <ChevronLeft strokeWidth={1.75} aria-hidden />
          </button>

          <div
            ref={railRef}
            aria-label="JETOUR загварууд"
            onKeyDown={onKeyDown}
            className="mdlsel__thumbs scrollbar-hide"
          >
            {models.map((mm, i) => {
              const selected = i === safeActive;
              const inner = (
                <>
                  <span className="mdlsel__thumb-img">
                    <Image
                      src={modelSideImage(mm)}
                      alt=""
                      fill
                      sizes="130px"
                      loading="lazy"
                      draggable={false}
                      className="mdlsel__img"
                    />
                  </span>
                  <span className="mdlsel__thumb-name">{shortName(mm)}</span>
                </>
              );

              return selected ? (
                <Link
                  key={mm.id}
                  href={`/models/${mm.id}`}
                  aria-current="true"
                  className="mdlsel__thumb is-active"
                >
                  {inner}
                </Link>
              ) : (
                <button
                  key={mm.id}
                  type="button"
                  disabled={busy}
                  aria-label={`${shortName(mm)} загварыг сонгох`}
                  onClick={() => go(i, i > safeActive ? 1 : -1)}
                  className="mdlsel__thumb"
                >
                  {inner}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={next}
            disabled={busy}
            aria-label="Дараагийн загвар"
            className="mdlsel__arrow"
          >
            <ChevronRight strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <Link href={`/models/${m.id}`} className="mdlsel__more">
          Дэлгэрэнгүй үзэх
        </Link>
      </div>
    </section>
  );
}
