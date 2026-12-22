"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAutoplay } from "@/hooks/use-autoplay";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { VideoSources } from "./film-stage";
import { Poster } from "./poster";

const SERIES = [
  {
    title: "JETOUR-T SERIES",
    sub: "Хил хязгаарыг давсан аялал",
    href: "/series/t",
    video: "/home/series/t-series.mp4",
    poster: "/home/series/t-series-poster.webp",
    cta: "JETOUR T цувралыг үзэх",
  },
  {
    title: "JETOUR-G SERIES",
    sub: "Бартаат замын тансаг хэрэглээний шинэ түвшин",
    href: "/series/g",
    video: "/home/series/g-series.mp4",
    poster: "/home/series/g-series-poster.webp",
    cta: "JETOUR G цувралыг үзэх",
  },
];

const HOVER = "(hover: hover) and (pointer: fine) and (min-width: 48rem)";

const canHover = () => window.matchMedia(HOVER).matches;

export function SeriesSplit() {
  const router = useRouter();
  const autoplay = useAutoplay();
  const reduce = useReducedMotion();
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const v = target as HTMLVideoElement;
          if (!isIntersecting) v.pause();
          else if (autoplay && !canHover()) v.play().catch(() => {});
        }
      },
      { threshold: 0.5 }
    );
    videos.current.forEach((v) => v && io.observe(v));
    return () => io.disconnect();
  }, [autoplay]);

  const toggle = (i: number, on: boolean) => {
    const v = videos.current[i];
    if (!v || reduce || !canHover()) return;
    if (on) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <section className="srs" aria-labelledby="srs-heading">
      <h2 id="srs-heading" className="sr-only">
        JETOUR T ба G цуврал
      </h2>
      {SERIES.map((s, i) => (
        <div
          key={s.href}
          className="srs__panel"
          onPointerEnter={() => toggle(i, true)}
          onPointerLeave={() => toggle(i, false)}
          onFocus={() => toggle(i, true)}
          onBlur={() => toggle(i, false)}
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("a")) router.push(s.href);
          }}
        >
          <Poster src={s.poster} />
          <video
            ref={(el) => {
              videos.current[i] = el;
            }}
            className="srs__video"
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
          >
            <VideoSources src={s.video} />
          </video>
          <div className="srs__shade" aria-hidden="true" />
          <div className="srs__body">
            <h3 className="srs__title">{s.title}</h3>
            <p className="srs__sub">{s.sub}</p>
            <Link href={s.href} className="srs__btn" aria-label={s.cta}>
              Дэлгэрэнгүй
            </Link>
          </div>
        </div>
      ))}
    </section>
  );
}
