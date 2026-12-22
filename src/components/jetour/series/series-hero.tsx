"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useAutoplay } from "@/hooks/use-autoplay";
import { VideoSources } from "../film-stage";
import { Poster } from "../poster";
import type { Series } from "@/lib/series";

const C = 2 * Math.PI * 20;

export function SeriesHero({ id, name, hero }: { id: string; name: string; hero: Series["hero"] }) {
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const [playing, setPlaying] = useState(false);
  const autoplay = useAutoplay();

  useEffect(() => {
    if (autoplay) video.current?.play().catch(() => {});
  }, [autoplay]);

  const progress = () => {
    const v = video.current;
    if (v?.duration && ring.current) {
      ring.current.style.strokeDashoffset = String(C * (1 - v.currentTime / v.duration));
    }
  };

  const toggle = () => {
    const v = video.current;
    if (v?.paused) v.play().catch(() => {});
    else v?.pause();
  };

  const { slogan } = hero;

  return (
    <section className="sp-screen sp-hero" data-series={id}>
      <Poster src={hero.poster} priority />
      <video
        ref={video}
        className="sp-hero__video"
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        onTimeUpdate={progress}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <VideoSources src={hero.video} />
      </video>

      <div className="sp-hero__body">
        <h1 className="sp-hero__title sp-rise">
          <span className="sr-only">JETOUR </span>
          <span className="sp-hero__about">ABOUT</span> {name}
        </h1>
        <picture>
          {slogan.mobile && <source media="(max-width: 767px)" srcSet={slogan.mobile} />}
          <img
            src={slogan.src}
            alt={slogan.alt}
            width={slogan.width}
            height={slogan.height}
            className="sp-hero__slogan sp-rise"
          />
        </picture>
      </div>

      <button
        type="button"
        className="sp-hero__toggle"
        onClick={toggle}
        aria-label={playing ? "Бичлэгийг зогсоох" : "Бичлэгийг тоглуулах"}
      >
        <svg viewBox="0 0 44 44" className="sp-hero__progress" aria-hidden="true">
          <circle cx="22" cy="22" r="20" className="sp-hero__track" />
          <circle
            ref={ring}
            cx="22"
            cy="22"
            r="20"
            className="sp-hero__ring"
            strokeDasharray={C}
            strokeDashoffset={C}
          />
        </svg>
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
    </section>
  );
}
