"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useAutoplay } from "@/hooks/use-autoplay";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Poster } from "./poster";

const FOCUS = { top: "object-top", center: "object-center", bottom: "object-bottom" } as const;
const WIDE_FOCUS = { top: "md:object-top", center: "md:object-center", bottom: "md:object-bottom" } as const;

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
  const autoplay = useAutoplay();
  const wide = useMediaQuery("(min-width: 768px)");
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const choice = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const source = srcMobile && !wide ? srcMobile : src;
  const fit = srcMobile ? WIDE_FOCUS[focus] : FOCUS[focus];

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let inView = false;

    const sync = () => {
      if (!inView) videoRef.current?.pause();
      else if (!document.hidden && (choice.current ?? autoplay)) videoRef.current?.play().catch(() => {});
    };
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        sync();
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    observer.observe(stage);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [autoplay, source]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    choice.current = video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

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
        {poster && (
          <Poster
            src={poster}
            srcMobile={srcMobile ? posterMobile : undefined}
            mobile="(max-width: 767px)"
            className={fit}
          />
        )}
        {wide !== null && (
          <video
            key={source}
            ref={videoRef}
            className={`absolute inset-0 h-full w-full object-cover ${fit}`}
            muted
            loop
            playsInline
            preload="none"
            disablePictureInPicture
            aria-label={label}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          >
            <VideoSources src={source} />
          </video>
        )}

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
