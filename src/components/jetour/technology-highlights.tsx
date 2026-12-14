"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BLUR_DATA_URL } from "@/lib/image";
import { useDragSwipe } from "@/hooks/use-drag";
import { cyclicOffset, slideJumped, arrowKeyNav } from "@/lib/slider";

export type TechnologyHighlight = {
  id: string;
  title: string;
  description: string;
  image: string;
  imageMobile?: string;
  alt: string;
  label?: string;
};

export function TechnologyHighlights({
  id = "technology",
  eyebrow,
  title,
  subtitle,
  aspect,
  layout,
  items,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  aspect?: number;
  layout?: "editorial" | "overlay";
  items: TechnologyHighlight[];
}) {
  const total = items.length;
  const [nav, setNav] = useState({ active: 0, from: 0 });
  const { active, from } = nav;

  const step = useCallback(
    (dir: 1 | -1) =>
      setNav((s) => ({ active: (s.active + dir + total) % total, from: s.active })),
    [total]
  );
  const next = useCallback(() => step(1), [step]);
  const prev = useCallback(() => step(-1), [step]);
  const goTo = useCallback((i: number) => setNav((s) => ({ active: i, from: s.active })), []);

  const [dragDx, setDragDx] = useState(0);
  const dragging = dragDx !== 0;
  const swipe = useDragSwipe({ onNext: next, onPrev: prev, threshold: 48, onMove: setDragDx });

  const onKeyDown = arrowKeyNav({ next, prev });

  const preloaded = useRef(new Set<string>());
  useEffect(() => {
    if (total < 2) return;
    const nextItem = items[(active + 1) % total];
    const upcoming = window.matchMedia("(max-width: 599px)").matches
      ? nextItem?.imageMobile ?? nextItem?.image
      : nextItem?.image;
    if (!upcoming || preloaded.current.has(upcoming)) return;
    preloaded.current.add(upcoming);
    const img = new window.Image();
    img.src = upcoming;
  }, [active, items, total]);

  if (total === 0) return null;

  const cur = items[active];
  const labelled = items.some((f) => Boolean(f.label));
  const editorial = layout === "editorial";
  const overlay = layout === "overlay";

  return (
    <section
      id={id}
      className={`x50tech scroll-mt-16${layout ? ` x50tech--${layout}` : ""}`}
      aria-label={title}
      style={aspect ? ({ "--tech-aspect": String(aspect) } as React.CSSProperties) : undefined}
    >
      <div className="container-page">
        <header className="x50tech__head">
          {eyebrow && <p className="x50tech__eyebrow">{eyebrow}</p>}
          <h2 className="x50tech__title">{title}</h2>
          {subtitle && <p className="x50tech__sub">{subtitle}</p>}
        </header>

        <div
          className={`x50tech__list ${total > 1 ? swipe.className : ""}`}
          style={total > 1 ? swipe.style : undefined}
          {...(total > 1 ? swipe.handlers : {})}
          onKeyDown={total > 1 ? onKeyDown : undefined}
          tabIndex={total > 1 ? 0 : undefined}
          role="group"
          aria-roledescription="carousel"
          aria-label={title}
        >
          {items.map((f, i) => {
            const off = cyclicOffset(i, active, total);
            const isActive = off === 0;
            const frozen = dragging || slideJumped(i, from, active, total);
            const photo = {
              src: f.image,
              alt: f.alt,
              fill: true,
              loading: "lazy",
              draggable: false,
              sizes: overlay ? "100vw" : "(max-width: 1023px) 100vw, 62vw",
              className: "x50tech__img",
            } as const;
            const mobile = f.imageMobile && getImageProps({ ...photo, src: f.imageMobile, sizes: "100vw" }).props;

            return (
              <article
                key={f.id}
                className={`x50tech__row${isActive ? " is-active" : ""}`}
                aria-hidden={!isActive}
                style={{
                  transform: `translateX(calc(${off * 100}% + ${dragDx}px))`,
                  ...(frozen ? { transition: "none" } : null),
                }}
              >
                <div className="x50tech__media">
                  <div
                    className="x50tech__parallax"
                    style={overlay ? undefined : {
                      transform: `translateX(calc(${off * 8}% - ${dragDx * 0.08}px))`,
                      ...(frozen ? { transition: "none" } : null),
                    }}
                  >
                    {mobile ? (
                      <picture>
                        <source media="(max-width: 599px)" srcSet={mobile.srcSet} sizes={mobile.sizes} />
                        <img {...getImageProps(photo).props} alt={f.alt} />
                      </picture>
                    ) : (
                      <Image
                        {...photo}
                        alt={f.alt}
                        placeholder="blur"
                        blurDataURL={BLUR_DATA_URL}
                      />
                    )}
                  </div>
                </div>

                <div className="x50tech__copy">
                  {editorial && total > 1 && (
                    <p className="x50tech__index" aria-hidden>
                      <span className="x50tech__index-now">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {` / ${String(total).padStart(2, "0")}`}
                    </p>
                  )}
                  <h3 className="x50tech__name">{f.title}</h3>
                  {f.description && <p className="x50tech__text">{f.description}</p>}
                </div>
              </article>
            );
          })}

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Өмнөх онцлог"
                className="x50tech__edge x50tech__edge--prev"
              >
                <ChevronLeft size={22} strokeWidth={1.75} aria-hidden />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Дараагийн онцлог"
                className="x50tech__edge x50tech__edge--next"
              >
                <ChevronRight size={22} strokeWidth={1.75} aria-hidden />
              </button>
            </>
          )}
        </div>

        {total > 1 && (
          <div className={`x50tech__progress${labelled ? " x50tech__progress--named" : ""}`}>
            {items.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={f.title}
                aria-current={i === active}
                className="x50tech__seg"
              >
                {labelled && (
                  <span className="x50tech__seg-label">{f.label ?? f.title}</span>
                )}
              </button>
            ))}
          </div>
        )}

        {!overlay && labelled && total > 1 && (
          <p className="x50tech__counter" aria-hidden>
            <span className="x50tech__counter-now">
              {String(active + 1).padStart(2, "0")}
            </span>
            {` / ${String(total).padStart(2, "0")}`}
          </p>
        )}

        {total > 1 && (
          <p className="sr-only" role="status" aria-atomic="true">
            {`${active + 1} / ${total} — ${cur?.title ?? ""}`}
          </p>
        )}
      </div>
    </section>
  );
}
