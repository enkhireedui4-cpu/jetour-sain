"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useReducedMotion } from "framer-motion";

const FOCUS = { top: "50% 0%", center: "50% 50%", bottom: "50% 100%" } as const;

export function VideoSources({ src }: { src: string }) {
  const webm = src.endsWith(".mp4") ? src.replace(/\.mp4$/, ".webm") : null;
  return (
    <>
      {webm && <source src={webm} type='video/webm; codecs="vp9"' />}
      <source src={src} type="video/mp4" />
    </>
  );
}

export function FilmStage({
  src,
  srcMobile,
  poster,
  posterMobile,
  focus = "top",
  label,
}: {
  src: string;
  srcMobile?: string;
  poster?: string;
  posterMobile?: string;
  focus?: "top" | "center" | "bottom";
  label: string;
}) {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const wideRef = useRef<HTMLVideoElement>(null);
  const tallRef = useRef<HTMLVideoElement>(null);
  const inView = useRef(false);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);

  const activeVideo = () =>
    [tallRef.current, wideRef.current].find((v) => v && v.offsetParent !== null) ?? null;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const sync = () => {
      const active = activeVideo();
      for (const v of [tallRef.current, wideRef.current]) {
        if (v && v !== active) v.pause();
      }
      if (!active) return;
      const shouldPlay = inView.current && !document.hidden && !userPaused.current && !reduce;
      if (shouldPlay) active.play().catch(() => {});
      else if (!inView.current) active.pause();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        sync();
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    io.observe(stage);

    document.addEventListener("visibilitychange", sync);
    const mq = window.matchMedia("(min-width: 768px)");
    mq.addEventListener("change", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      mq.removeEventListener("change", sync);
    };
  }, [reduce]);

  const toggle = () => {
    const v = activeVideo();
    if (!v) return;
    if (v.paused) {
      userPaused.current = false;
      v.play().catch(() => {});
    } else {
      userPaused.current = true;
      v.pause();
    }
  };

  const videoProps = {
    preload: "none" as const,
    muted: true,
    loop: true,
    playsInline: true,
    disablePictureInPicture: true,
    "aria-label": label,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
  };
  const fit = "absolute inset-0 h-full w-full object-cover";

  return (
    <section id="film" aria-label={label} className="scroll-mt-16 bg-black">
      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden ${
          srcMobile
            ? "h-[calc(100svh-4rem)]"
            : "aspect-video md:aspect-auto md:h-[calc(100svh-4rem)]"
        }`}
      >
        {srcMobile && (
          <video
            key={srcMobile}
            ref={tallRef}
            poster={posterMobile ?? poster}
            className={`${fit} md:hidden`}
            {...videoProps}
          >
            <VideoSources src={srcMobile} />
          </video>
        )}
        <video
          key={src}
          ref={wideRef}
          poster={poster}
          className={srcMobile ? `${fit} hidden md:block` : fit}
          style={{ objectPosition: FOCUS[focus] }}
          {...videoProps}
        >
          <VideoSources src={src} />
        </video>

        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Бичлэгийг зогсоох" : "Бичлэгийг тоглуулах"}
          className="absolute bottom-4 right-4 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#17181B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:bottom-6 lg:right-6"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
        </button>
      </div>
    </section>
  );
}
