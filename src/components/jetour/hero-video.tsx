"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { VideoSources } from "./film-stage";

export type HeroSlideVideo = {
  src: string;
  srcMobile: string;
  poster: string;
  posterMobile: string;
};

/** HeroImage-ийн `<source media>`-тэй ижил зааг */
const WIDE = "(min-width: 1024px)";

/**
 * Hero слайдын бичлэг. Утас, десктоп хоёр тусдаа хэмжээтэй файл авна. Аль
 * нэг нь CSS-ээр нуугдсан ч зөвхөн харагдаж буй нь `play()` авдаг тул нөгөө
 * файл татагдахгүй. Слайд идэвхтэй болох бүрт эхнээс нь тоглуулна.
 * Хөдөлгөөн багасгах тохиргоотой үед poster л харагдана.
 */
export function HeroVideo({ video, active, label, playbackClassName }: {
  video: HeroSlideVideo;
  active: boolean;
  label: string;
  playbackClassName?: string;
}) {
  const wideRef = useRef<HTMLVideoElement>(null);
  const tallRef = useRef<HTMLVideoElement>(null);
  const playbackPreference = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();
  const hasPlaybackControl = Boolean(playbackClassName);

  useEffect(() => {
    const wide = window.matchMedia(WIDE);
    const updatePlayback = (resizing: boolean) => {
      const shown = wide.matches ? wideRef.current : tallRef.current;
      const hidden = wide.matches ? tallRef.current : wideRef.current;
      hidden?.pause();
      if (!shown) return;
      if (resizing) shown.currentTime = hidden?.currentTime ?? 0;
      if (!active || !(playbackPreference.current ?? !reduce)) {
        shown.pause();
        return;
      }
      if (!resizing) shown.currentTime = 0;
      shown.play().catch(() => {});
    };

    updatePlayback(false);
    if (hasPlaybackControl) {
      const onBreakpointChange = () => {
        const shown = wide.matches ? wideRef.current : tallRef.current;
        setPlaying(Boolean(shown && !shown.paused));
        updatePlayback(true);
      };
      wide.addEventListener("change", onBreakpointChange);
      return () => wide.removeEventListener("change", onBreakpointChange);
    }
  }, [active, hasPlaybackControl, reduce]);

  const currentVideo = () => window.matchMedia(WIDE).matches ? wideRef.current : tallRef.current;
  const togglePlayback = () => {
    const shown = currentVideo();
    if (!shown) return;
    playbackPreference.current = shown.paused;
    if (shown.paused) shown.play().catch(() => {});
    else shown.pause();
  };

  const common = {
    muted: true,
    loop: true,
    playsInline: true,
    // Зөвхөн play() авсан (харагдаж буй) бичлэг татагдана
    preload: "none",
    "aria-label": label,
    disablePictureInPicture: true,
  } as const;

  const playbackEvents = hasPlaybackControl ? {
    onPlay: (event: React.SyntheticEvent<HTMLVideoElement>) => {
      if (event.currentTarget === currentVideo()) setPlaying(true);
    },
    onPause: (event: React.SyntheticEvent<HTMLVideoElement>) => {
      if (event.currentTarget === currentVideo()) setPlaying(false);
    },
  } : undefined;

  return (
    <>
      <video
        ref={tallRef}
        poster={video.posterMobile}
        className="absolute inset-0 h-full w-full object-cover lg:hidden"
        {...common}
        {...playbackEvents}
      >
        <VideoSources src={video.srcMobile} />
      </video>
      <video
        ref={wideRef}
        poster={video.poster}
        className="absolute inset-0 hidden h-full w-full object-cover lg:block"
        {...common}
        {...playbackEvents}
      >
        <VideoSources src={video.src} />
      </video>
      {hasPlaybackControl && (
        <button
          type="button"
          className={playbackClassName}
          onClick={togglePlayback}
          aria-label={playing ? "Бичлэгийг түр зогсоох" : "Бичлэгийг тоглуулах"}
        >
          {playing ? <Pause size={21} aria-hidden /> : <Play size={21} aria-hidden />}
        </button>
      )}
    </>
  );
}
