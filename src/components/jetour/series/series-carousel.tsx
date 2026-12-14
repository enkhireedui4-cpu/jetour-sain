"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ArtImage } from "./art-image";
import type { SeriesSlide } from "@/lib/series";

export function SeriesCarousel({ slides, variant }: {
  slides: SeriesSlide[];
  variant: "center" | "start" | "milestone";
}) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [edge, setEdge] = useState({ start: true, end: false });
  const center = variant === "center";

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0;
    const anchor = center ? box.left + box.width / 2 : box.left + pad;
    let best = 0;
    let dist = Infinity;
    [...el.children].forEach((child, i) => {
      const r = child.getBoundingClientRect();
      const d = Math.abs((center ? r.left + r.width / 2 : r.left) - anchor);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setActive(best);
    setEdge({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 2 });
  }, [center]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sync);
    };
    sync();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sync]);

  const go = (i: number) => {
    const el = track.current;
    const item = el?.children[Math.max(0, Math.min(i, slides.length - 1))] as HTMLElement | undefined;
    if (!el || !item) return;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0;
    el.scrollTo({
      left: center ? item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2 : item.offsetLeft - pad,
      behavior: "smooth",
    });
  };

  const years = variant === "milestone" ? [...new Set(slides.map((s) => s.date?.slice(0, 4)))] : [];
  const year = slides[active]?.date?.slice(0, 4);

  return (
    <div className={`spc spc--${variant}`}>
      <div className="spc__frame">
        <div ref={track} className="spc__track">
          {slides.map((s, i) => (
            <article key={s.src} className="spc__card" data-on={i === active}>
              <div className="spc__media">
                <ArtImage
                  image={s}
                  alt={s.title ?? s.text}
                  sizes={variant === "milestone" ? "(max-width: 767px) 80vw, 36vw" : "(max-width: 767px) 90vw, 80vw"}
                  className="spc__img"
                />
              </div>
              <div className="spc__cap">
                {s.date && <time className="spc__date">{s.date}</time>}
                {s.title && <h3 className="spc__title">{s.title}</h3>}
                <p className="spc__text">{s.text}</p>
              </div>
            </article>
          ))}
        </div>
        <button type="button" className="spc__arrow spc__arrow--prev" onClick={() => go(active - 1)} disabled={edge.start} aria-label="Өмнөх">
          <ChevronLeft size={18} />
        </button>
        <button type="button" className="spc__arrow spc__arrow--next" onClick={() => go(active + 1)} disabled={edge.end} aria-label="Дараах">
          <ChevronRight size={18} />
        </button>
      </div>

      {years.length > 1 && (
        <div className="spc__years">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              className="spc__year"
              data-on={y === year}
              onClick={() => go(slides.findIndex((s) => s.date?.startsWith(y ?? "")))}
            >
              {y}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
