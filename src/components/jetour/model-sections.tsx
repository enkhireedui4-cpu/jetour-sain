"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BLUR_DATA_URL } from "@/lib/image";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useDragSwipe } from "@/hooks/use-drag";
import { cyclicOffset, slideJumped, arrowKeyNav } from "@/lib/slider";
import { TechnologyHighlights } from "@/components/jetour/technology-highlights";
import { PremiumFeatures } from "@/components/jetour/premium-features";
import type { ModelSection, ModelSectionItem } from "@/lib/cms";

export function ModelSections({ sections, alt, sectionLayouts }: {
  sections: ModelSection[];
  alt: string;
  sectionLayouts?: Readonly<Partial<Record<string, "overlay">>>;
}) {
  return (
    <>
      {sections.map((s) => {
        const overlay = sectionLayouts?.[s.id] === "overlay";
        const kind = overlay ? "strip" : s.kind;
        if (kind === "spread") return <ModelSpread key={s.id} section={s} alt={alt} />;
        if (kind === "band") return <ModelBand key={s.id} section={s} alt={alt} />;
        if (kind === "stage") return <ModelStage key={s.id} section={s} alt={alt} />;
        if (kind === "peek")
          return (
            <PremiumFeatures
              key={s.id}
              id={s.id}
              title={s.title ?? ""}
              subtitle={s.subtitle}
              features={s.items.map((it, i) => ({
                id: `${s.id}-${i}`,
                title: it.title ?? "",
                description: it.text ?? "",
                image: it.image,
                alt: it.alt ?? `${alt} — ${it.title ?? ""}`,
              }))}
            />
          );
        return (
          <TechnologyHighlights
            key={s.id}
            id={s.id}
            title={s.title ?? ""}
            subtitle={s.subtitle}
            aspect={s.aspect?.wide}
            layout={overlay ? "overlay" : s.stripLayout}
            items={s.items.map((it, i) => ({
              id: `${s.id}-${i}`,
              title: it.title ?? "",
              description: it.text ?? "",
              image: it.image,
              imageMobile: overlay ? it.imageMobile : undefined,
              alt: it.alt ?? `${alt} — ${it.title ?? ""}`,
              label: it.label,
            }))}
          />
        );
      })}
    </>
  );
}

function ModelSpread({ section, alt }: { section: ModelSection; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const wide = useMediaQuery("(min-width: 1024px)");

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const up = useTransform(scrollYProgress, [0, 1], ["4%", "-4%"]);
  const down = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);

  const drift = wide && !reduce;
  const [a, mid, b] = section.items;
  if (!a || !mid || !b) return null;

  return (
    <section id={section.id} className="xspread scroll-mt-16" aria-label={section.title ?? alt}>
      <div className="xspread__grid" ref={ref}>
        <SpreadSide item={a} alt={alt} side="a" y={drift ? up : undefined} />

        <header className="xspread__head">
          {section.title && <h2 className="xspread__title">{section.title}</h2>}
          {section.subtitle && <p className="xspread__sub">{section.subtitle}</p>}
        </header>

        <div className="xspread__mid">
          <SplitImage
            item={mid}
            alt={alt}
            cls="xspread__img"
            wideSizes="min(34vw, 460px)"
            narrowSizes="100vw"
          />
        </div>

        <SpreadSide item={b} alt={alt} side="b" y={drift ? down : undefined} />

        <SpreadCaption item={a} slot="a" />
        <SpreadCaption item={mid} slot="m" />
        <SpreadCaption item={b} slot="b" />
      </div>
    </section>
  );
}

function SpreadSide({
  item,
  alt,
  side,
  y,
}: {
  item: ModelSectionItem;
  alt: string;
  side: "a" | "b";
  y?: ReturnType<typeof useTransform<number, string>>;
}) {
  return (
    <div className={`xspread__side xspread__side--${side}`}>
      <motion.div className="xspread__drift" style={y ? { y } : undefined}>
        <SplitImage
          item={item}
          alt={alt}
          cls="xspread__img"
          wideSizes="33vw"
          narrowSizes="100vw"
        />
      </motion.div>
    </div>
  );
}

function SplitImage({
  item,
  alt,
  cls,
  wideSizes,
  narrowSizes,
}: {
  item: ModelSectionItem;
  alt: string;
  cls: string;
  wideSizes: string;
  narrowSizes: string;
}) {
  const label = item.alt ?? `${alt} — ${item.title ?? ""}`;
  const hasMobile = Boolean(item.imageMobile);

  return (
    <>
      {hasMobile && (
        <Image
          src={item.imageMobile!}
          alt={label}
          fill
          loading="lazy"
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          sizes={`(min-width: 1024px) 1px, ${narrowSizes}`}
          className={`${cls} lg:hidden`}
        />
      )}
      <Image
        src={item.image}
        alt={label}
        fill
        loading="lazy"
        placeholder="blur"
        blurDataURL={BLUR_DATA_URL}
        sizes={hasMobile ? `(min-width: 1024px) ${wideSizes}, 1px` : `(min-width: 1024px) ${wideSizes}, ${narrowSizes}`}
        className={`${cls}${hasMobile ? " hidden lg:block" : ""}`}
      />
    </>
  );
}

function SpreadCaption({ item, slot }: { item: ModelSectionItem; slot: "a" | "m" | "b" }) {
  if (!item.title && !item.text) return null;
  return (
    <div className={`xspread__cap xspread__cap--${slot}`}>
      {item.title && <h3 className="xspread__name">{item.title}</h3>}
      {item.text && <p className="xspread__text">{item.text}</p>}
    </div>
  );
}

function ModelStage({ section, alt }: { section: ModelSection; alt: string }) {
  const items = section.items;
  const total = items.length;
  const [nav, setNav] = useState({ active: 0, from: 0 });
  const { active, from } = nav;

  const step = useCallback(
    (dir: 1 | -1) => setNav((s) => ({ active: (s.active + dir + total) % total, from: s.active })),
    [total]
  );
  const next = useCallback(() => step(1), [step]);
  const prev = useCallback(() => step(-1), [step]);
  const goTo = useCallback((i: number) => setNav((s) => ({ active: i, from: s.active })), []);

  const [dragDx, setDragDx] = useState(0);
  const dragging = dragDx !== 0;
  const swipe = useDragSwipe({ onNext: next, onPrev: prev, threshold: 48, onMove: setDragDx });

  const onKeyDown = arrowKeyNav({ next, prev });

  if (total === 0) return null;
  const cur = items[active];

  return (
    <section
      id={section.id}
      className={`xstage scroll-mt-16${section.fitViewport ? " xstage--fit" : ""}`}
      aria-label={section.title ?? alt}
      style={
        {
          ...(section.aspect?.wide ? { "--xg-aspect-w": String(section.aspect.wide) } : null),
          ...(section.aspect?.narrow ? { "--xg-aspect-n": String(section.aspect.narrow) } : null),
        } as React.CSSProperties
      }
    >
      <div
        className={`xstage__frame ${total > 1 ? swipe.className : ""}`}
        style={total > 1 ? swipe.style : undefined}
        {...(total > 1 ? swipe.handlers : {})}
        onKeyDown={total > 1 ? onKeyDown : undefined}
        tabIndex={total > 1 ? 0 : undefined}
        role="group"
        aria-roledescription="carousel"
        aria-label={section.title ?? alt}
      >
        {items.map((it, i) => {
          const off = cyclicOffset(i, active, total);
          const frozen = dragging || slideJumped(i, from, active, total);
          return (
            <div
              key={it.image}
              className="xstage__slide"
              aria-hidden={off !== 0}
              style={{
                transform: `translateX(calc(${off * 100}% + ${dragDx}px))`,
                ...(frozen ? { transition: "none" } : null),
              }}
            >
              <SplitImage item={it} alt={alt} cls="xstage__img" wideSizes="100vw" narrowSizes="100vw" />
            </div>
          );
        })}

        {section.title && <h2 className="xstage__title">{section.title}</h2>}

        <div className="xstage__copy" key={cur.image}>
          <h3 className="xstage__name">{cur.title}</h3>
          {cur.text && <p className="xstage__text">{cur.text}</p>}
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Өмнөх кадр"
              className="xstage__edge xstage__edge--prev"
            >
              <ChevronLeft size={24} strokeWidth={1.5} aria-hidden />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Дараагийн кадр"
              className="xstage__edge xstage__edge--next"
            >
              <ChevronRight size={24} strokeWidth={1.5} aria-hidden />
            </button>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="container-page">
          <div className="xstage__progress">
            {items.map((it, i) => (
              <button
                key={it.image}
                type="button"
                onClick={() => goTo(i)}
                aria-label={it.title}
                aria-current={i === active}
                className="xstage__seg"
              />
            ))}
          </div>
        </div>
      )}

      {total > 1 && (
        <p className="sr-only" role="status" aria-atomic="true">
          {`${active + 1} / ${total} — ${cur.title ?? ""}`}
        </p>
      )}
    </section>
  );
}

function ModelBand({ section, alt }: { section: ModelSection; alt: string }) {
  const item = section.items[0];
  if (!item) return null;

  return (
    <section id={section.id} className="xband scroll-mt-16" aria-label={section.title ?? item.title ?? alt}>
      <div className="xband__media">
        <SplitImage item={item} alt={alt} cls="xband__img" wideSizes="100vw" narrowSizes="100vw" />
        <div className="xband__scrim" aria-hidden />
      </div>
      <div className="xband__copy">
        {item.title && <h2 className="xband__title">{item.title}</h2>}
        {item.text && <p className="xband__text">{item.text}</p>}
      </div>
    </section>
  );
}
