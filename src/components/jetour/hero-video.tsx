"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { VideoSources } from "./film-stage";

export type HeroSlideVideo = {
  src: string;
  srcMobile: string;
  poster: string;
  posterMobile: string;
};

/** HeroImage-ийн `<source media>`-тэй ижил зааг */
const MOBILE = "(max-width: 1023px)";

/**
 * Hero слайдын бичлэг. Утас, десктоп хоёр тусдаа хэмжээтэй файл авна. Аль
 * нэг нь CSS-ээр нуугдсан ч зөвхөн харагдаж буй нь `play()` авдаг тул нөгөө
 * файл татагдахгүй. Слайд идэвхтэй болох бүрт эхнээс нь тоглуулна.
 * Хөдөлгөөн багасгах тохиргоотой үед poster л харагдана.
 */
export function HeroVideo({ video, active, label }: {
  video: HeroSlideVideo;
  active: boolean;
  label: string;
}) {
  const wideRef = useRef<HTMLVideoElement>(null);
  const tallRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const mobile = window.matchMedia(MOBILE).matches;
    const shown = mobile ? tallRef.current : wideRef.current;
    const hidden = mobile ? wideRef.current : tallRef.current;
    hidden?.pause();
    if (!shown) return;
    if (!active || reduce) {
      shown.pause();
      return;
    }
    shown.currentTime = 0;
    // Автоплэй хориглогдвол poster үлдэнэ — алдаа биш
    shown.play().catch(() => {});
  }, [active, reduce]);

  const common = {
    muted: true,
    loop: true,
    playsInline: true,
    // Зөвхөн play() авсан (харагдаж буй) бичлэг татагдана
    preload: "none",
    "aria-label": label,
    disablePictureInPicture: true,
  } as const;

  return (
    <>
      <video
        ref={tallRef}
        poster={video.posterMobile}
        className="absolute inset-0 h-full w-full object-cover lg:hidden"
        {...common}
      >
        <VideoSources src={video.srcMobile} />
      </video>
      <video
        ref={wideRef}
        poster={video.poster}
        className="absolute inset-0 hidden h-full w-full object-cover lg:block"
        {...common}
      >
        <VideoSources src={video.src} />
      </video>
    </>
  );
}
