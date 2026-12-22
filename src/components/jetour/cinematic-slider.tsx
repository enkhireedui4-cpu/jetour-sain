"use client";

import { memo, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BLUR_DATA_URL } from "@/lib/image";
import { useDragSwipe } from "@/hooks/use-drag";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cyclicOffset, slideJumped } from "@/lib/slider";

export type CinematicSlide = {
  image: string;
  imageMobile?: string;
  alt?: string;
};

type Props = {
  slides: CinematicSlide[];
  alt: string;
  autoplay?: boolean;
  interval?: number;
  priority?: boolean;
  className?: string;
};

const SWIPE_DISTANCE = 60;

const SlideImage = memo(function SlideImage({
  slide,
  alt,
  priority,
}: {
  slide: CinematicSlide;
  alt: string;
  priority?: boolean;
}) {
  const imgAlt = slide.alt ?? alt;
  const common = {
    fill: true as const,
    priority,
    placeholder: "blur" as const,
    blurDataURL: BLUR_DATA_URL,
    draggable: false,
  };

  if (!slide.imageMobile) {
    return (
      <Image
        src={slide.image}
        alt={imgAlt}
        {...common}
        sizes="100vw"
        className="object-cover select-none"
      />
    );
  }

  return (
    <>
      <Image
        src={slide.imageMobile}
        alt={imgAlt}
        {...common}
        sizes="(min-width: 1024px) 1px, 100vw"
        className="lg:hidden object-cover select-none"
      />
      <Image
        src={slide.image}
        alt={imgAlt}
        {...common}
        sizes="(min-width: 1024px) 100vw, 1px"
        className="hidden lg:block object-cover select-none"
      />
    </>
  );
});

export function CinematicSlider({
  slides,
  alt,
  autoplay = true,
  interval = 5000,
  priority = false,
  className = "",
}: Props) {
  const reduce = useReducedMotion();
  const count = slides.length;

  const [nav, setNav] = useState({ active: 0, from: 0 });
  const { active: index, from } = nav;
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (delta: number) =>
      setNav((s) => ({ active: ((s.active + delta) % count + count) % count, from: s.active })),
    [count]
  );

  const goTo = useCallback(
    (target: number) => setNav((s) => (target === s.active ? s : { active: target, from: s.active })),
    []
  );

  const next = useCallback(() => go(1), [go]);
  const prev = useCallback(() => go(-1), [go]);

  const [dragDx, setDragDx] = useState(0);
  const dragging = dragDx !== 0;

  const swipe = useDragSwipe({
    onNext: next,
    onPrev: prev,
    threshold: SWIPE_DISTANCE,
    onStart: () => setPaused(true),
    onEnd: () => setPaused(false),
    onMove: setDragDx,
  });

  useEffect(() => {
    if (!autoplay || reduce || paused || dragging || count < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) next();
    }, interval);
    return () => window.clearInterval(t);
  }, [autoplay, reduce, paused, dragging, count, interval, next, index]);

  useEffect(() => {
    if (count < 2) return;
    const upcoming = slides[(index + 1) % count];
    const isNarrow =
      typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;
    const src = (isNarrow && upcoming.imageMobile) || upcoming.image;
    const img = new window.Image();
    img.src = src;
  }, [index, count, slides]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prev();
      }
    },
    [next, prev]
  );

  const kenBurnsMs = Math.max(interval + 3000, 8000);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={alt}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`absolute inset-0 overflow-hidden outline-none ${className}`}
    >
      <div
        className={`absolute inset-0 ${count > 1 ? swipe.className : ""}`}
        style={count > 1 ? swipe.style : undefined}
        {...(count > 1 ? swipe.handlers : {})}
      >
        {slides.map((s, i) => {
          const off = cyclicOffset(i, index, count);
          const frozen = dragging || slideJumped(i, from, index, count);

          return (
            <div
              key={i}
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              aria-hidden={off !== 0}
              className="cin__slide"
              style={{
                transform: `translateX(calc(${off * 100}% + ${dragDx}px))`,
                ...(frozen ? { transition: "none" } : null),
              }}
            >
              <div
                className={`cin__kb${off === 0 ? " is-active" : ""}`}
                style={{ transitionDuration: `${kenBurnsMs}ms` }}
              >
                <SlideImage slide={s} alt={alt} priority={priority && i === 0} />
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Өмнөх зураг"
            className="hidden lg:grid absolute left-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 place-items-center rounded-full bg-white/10 backdrop-blur-sm border border-white/25 text-white hover:bg-white hover:text-[#17181B] transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={next}
            aria-label="Дараагийн зураг"
            className="hidden lg:grid absolute right-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 place-items-center rounded-full bg-white/10 backdrop-blur-sm border border-white/25 text-white hover:bg-white hover:text-[#17181B] transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1"
            role="tablist"
            aria-label="Слайд сонгох"
          >
            {slides.map((_, i) => (
              <button
                key={i}
                role="tab"
                onClick={() => goTo(i)}
                aria-label={`${i + 1}-р зураг`}
                aria-selected={i === index}
                className="relative grid place-items-center h-11 w-11"
              >
                <span
                  className={`block h-1 rounded-full transition-all duration-500 ${
                    i === index ? "w-8 bg-[#E20A17]" : "w-3.5 bg-white/50 hover:bg-white/80"
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      )}

      <p className="sr-only" aria-live="polite">
        {index + 1} / {count}
      </p>
    </div>
  );
}
