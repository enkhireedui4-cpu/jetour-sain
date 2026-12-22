"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useAutoplay } from "@/hooks/use-autoplay";
import { useMediaQuery } from "@/hooks/use-media-query";
import { VideoSources } from "./film-stage";
import { Poster } from "./poster";

export type HeroSlideVideo = {
  src: string;
  srcMobile: string;
  poster: string;
  posterMobile: string;
};

export function HeroVideo({ video, active, label, priority, playbackClassName }: {
  video: HeroSlideVideo;
  active: boolean;
  label: string;
  priority?: boolean;
  playbackClassName?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const time = useRef(0);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const autoplay = useAutoplay();
  const wide = useMediaQuery("(min-width: 1024px)");
  const shouldPlay = active && (choice ?? autoplay ?? false);

  useEffect(() => {
    if (!active) return;
    time.current = 0;
    if (ref.current) ref.current.currentTime = 0;
  }, [active]);

  useEffect(() => {
    if (shouldPlay) ref.current?.play().catch(() => {});
    else ref.current?.pause();
  }, [shouldPlay, wide]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    setChoice(el.paused);
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <>
      <Poster src={video.poster} srcMobile={video.posterMobile} priority={priority} />
      {wide !== null && (
        <video
          key={String(wide)}
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          loop
          playsInline
          preload="none"
          aria-label={label}
          disablePictureInPicture
          onLoadedMetadata={(event) => {
            event.currentTarget.currentTime = time.current;
          }}
          onTimeUpdate={(event) => {
            time.current = event.currentTarget.currentTime;
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          <VideoSources src={wide ? video.src : video.srcMobile} />
        </video>
      )}
      {playbackClassName && (
        <button
          type="button"
          className={playbackClassName}
          onClick={toggle}
          aria-label={playing ? "Бичлэгийг түр зогсоох" : "Бичлэгийг тоглуулах"}
        >
          {playing ? <Pause size={21} aria-hidden /> : <Play size={21} aria-hidden />}
        </button>
      )}
    </>
  );
}
