const MODEL_DISPLAY_ORDER = ["g700", "t1", "t1-phev", "t2", "t2-phev", "x70-plus", "x50", "x1"];

function modelDisplayRank(id: string): number {
  const rank = MODEL_DISPLAY_ORDER.indexOf(id);
  return rank === -1 ? MODEL_DISPLAY_ORDER.length : rank;
}

export function compareModelDisplayOrder(a: { id: string }, b: { id: string }): number {
  return modelDisplayRank(a.id) - modelDisplayRank(b.id);
}

const MODEL_CUTOUT: Record<string, string> = {
  "x70-plus": "/menu/x70-plus.webp",
  x50: "/menu/x50.webp",
  x1: "/menu/x1-v2.webp",
  t1: "/menu/t1.webp",
  t2: "/menu/t2.webp",
  g700: "/menu/g700.webp",
  "t1-phev": "/menu/t1-phev.webp",
  "t2-phev": "/menu/t2-phev.webp",
};

const MODEL_SIDE: Record<string, string> = {
  "x70-plus": "/models/x70-plus/side.webp",
  x50: "/models/x50/side.webp",
  x1: "/models/x1/side.webp",
  t1: "/models/t1/side.webp",
  t2: "/models/t2/side.webp",
  g700: "/models/g700/side.webp",
  "t1-phev": "/models/t1-phev/side.webp",
  "t2-phev": "/models/t2-phev/side.webp",
};

export function hasModelSideImage(m: { id: string }): boolean {
  return Boolean(MODEL_SIDE[m.id]);
}

type MediaModel = { id: string; heroImage: string };

type ExistingModelImages = {
  showcase?: { hero?: string };
  colorImages?: { image: string }[];
  galleryImages?: string[];
  exteriorImagesOverride?: string[];
};

export function modelHeroImage(details: ExistingModelImages, fallback: string) {
  return details.showcase?.hero ?? details.colorImages?.[0]?.image ?? details.galleryImages?.[0] ?? fallback;
}

export function modelExteriorImages(details: ExistingModelImages, fallback: string[]) {
  return details.exteriorImagesOverride ??
    (details.colorImages?.length ? details.colorImages.map(({ image }) => image) : undefined) ??
    (details.galleryImages?.length ? details.galleryImages : fallback);
}

type HeroSlides = { heroSlides?: string[]; heroSlidesMobile?: string[] };

function trimMobileSlides(slides: string[]) {
  while (slides.length && !slides.at(-1)) slides.pop();
  return slides;
}

export function setModelMobileSlide(details: HeroSlides, index: number, image: string) {
  const mobile = Array.from({ length: Math.max(details.heroSlidesMobile?.length ?? 0, index + 1) }, (_, position) =>
    position === index ? image : details.heroSlidesMobile?.[position] ?? "");
  return { heroSlidesMobile: trimMobileSlides(mobile) };
}

export function removeModelHeroSlide(details: HeroSlides, index: number) {
  const heroSlides = (details.heroSlides ?? []).filter((_, position) => position !== index);
  return {
    heroSlides,
    heroSlidesMobile: trimMobileSlides((details.heroSlidesMobile ?? []).filter((_, position) => position !== index)),
    heroImageHidden: !heroSlides.length,
  };
}

type BundledVideo = {
  kind: "film" | "video";
  name: string;
  src: string;
  srcMobile?: string;
  poster: string;
  posterMobile?: string;
  focus?: "top" | "center" | "bottom";
};

export const bundledModelVideos: readonly BundledVideo[] = [
  {
    kind: "film", name: "X70 Plus · Өвлийн туршилт",
    src: "/models/x70-plus/video/film-desktop.mp4", srcMobile: "/models/x70-plus/video/film-mobile.mp4",
    poster: "/models/x70-plus/video/film-desktop-poster.webp", posterMobile: "/models/x70-plus/video/film-mobile-poster.webp",
  },
  {
    kind: "film", name: "X1 · Танилцуулга",
    src: "/models/x1/video/film.mp4", poster: "/models/x1/video/film-poster.webp", focus: "bottom",
  },
  {
    kind: "video", name: "G700 · Танк эргэлт",
    src: "/models/g700/video/tankturn-full.mp4", poster: "/models/g700/wide/rock.webp",
  },
];

export type HeroMetric = {
  label: string;
  source: string;
  wide?: boolean;
};

export type ModelHero = {
  video?: { src: string; srcMobile: string; poster: string; posterMobile: string };
  /** A still background for models without a hero film. */
  still?: { src: string; srcMobile: string };
  subtitle: string;
  phev?: boolean;
  metrics: HeroMetric[];
  shade?: number;
};

const heroVideo = (id: string) => ({
  src: `/models/${id}/video/page.mp4`,
  srcMobile: `/models/${id}/video/page-mobile.mp4`,
  poster: `/models/${id}/video/page-poster.webp`,
  posterMobile: `/models/${id}/video/page-poster-mobile.webp`,
});

const POWER: HeroMetric = { label: "Морины хүч", source: "power" };
const TORQUE: HeroMetric = { label: "Дээд зүтгэх хүч (Нм)", source: "torque", wide: true };
const CLEARANCE: HeroMetric = { label: "Газрын клиренс (мм)", source: "groundClearance" };
const DIMENSIONS: HeroMetric = { label: "Урт × өргөн × өндөр (мм)", source: "Урт × өргөн × өндөр", wide: true };
const WHEELBASE: HeroMetric = { label: "Тэнхлэг хоорондын зай (мм)", source: "wheelbase" };

const MODEL_HERO: Record<string, ModelHero> = {
  "x70-plus": {
    video: {
      src: "/models/x70-plus/video/film-desktop.mp4",
      srcMobile: "/models/x70-plus/video/film-mobile.mp4",
      poster: "/models/x70-plus/video/film-desktop-poster.webp",
      posterMobile: "/models/x70-plus/video/film-mobile-poster.webp",
    },
    subtitle: "Долоон суудалтай гэр бүлийн SUV",
    metrics: [POWER, TORQUE, WHEELBASE],
    shade: 0.3,
  },
  x50: {
    still: { src: "/models/x50/hero-banner.webp", srcMobile: "/models/x50/hero-banner-m.webp" },
    subtitle: "Өргөн зайтай гэр бүлийн SUV",
    metrics: [POWER, DIMENSIONS, WHEELBASE],
    shade: 0.3,
  },
  x1: {
    video: {
      src: "/models/x1/video/film.mp4",
      srcMobile: "/models/x1/video/film.mp4",
      poster: "/models/x1/video/film-poster.webp",
      posterMobile: "/models/x1/video/film-poster.webp",
    },
    subtitle: "Хотын хэрэглээнд зориулсан SUV",
    metrics: [POWER, TORQUE, WHEELBASE],
    shade: 0.3,
  },
  t1: {
    still: { src: "/models/t1/wide/lake-road.webp", srcMobile: "/models/t1/tall/lake-road.webp" },
    subtitle: "Дөрвөн дугуйн хөтлөгчтэй аяллын SUV",
    metrics: [POWER, TORQUE, WHEELBASE],
    shade: 0.3,
  },
  t2: {
    still: { src: "/models-hero/t2/1.jpg", srcMobile: "/models-hero/t2/1-hero.webp" },
    subtitle: "Бартаат замд зориулсан SUV",
    metrics: [POWER, TORQUE, CLEARANCE],
    shade: 0.3,
  },
  g700: {
    phev: true,
    video: heroVideo("g700"),
    subtitle: "Бартаат замд зориулсан хосолсон хөдөлгүүрт SUV",
    metrics: [POWER, DIMENSIONS, WHEELBASE],
  },
  "t1-phev": {
    phev: true,
    video: heroVideo("t1-phev"),
    subtitle: "Аялалд зориулсан хосолсон хөдөлгүүрт SUV",
    metrics: [{ label: "Моторын чадал (кВт)", source: "Моторын чадал" }, DIMENSIONS, WHEELBASE],
    shade: 0.5,
  },
  "t2-phev": {
    phev: true,
    video: heroVideo("t2-phev"),
    subtitle: "Хүчирхэг, бат бөх хосолсон хөдөлгүүрт SUV",
    metrics: [POWER, TORQUE, WHEELBASE],
    shade: 0.3,
  },
};

export function modelHero(id: string): ModelHero | null {
  return MODEL_HERO[id] ?? null;
}

export function modelCutout(m: MediaModel): string {
  return MODEL_CUTOUT[m.id] ?? m.heroImage;
}

export function modelCatalogImage(model: MediaModel, details: { cardImage?: string; cardImageHidden?: boolean }) {
  return details.cardImageHidden ? "" : details.cardImage || modelCutout(model);
}

export function modelMenuImage(m: MediaModel): string {
  return MODEL_SIDE[m.id] ?? modelCutout(m);
}

export function modelSideImage(m: MediaModel): string {
  return MODEL_SIDE[m.id] ?? modelCutout(m);
}

export type ModelMetric = { value: string; unit: string; label: string };

type SpecsModel = {
  specs: { length?: string; wheelbase?: string; groundClearance?: string };
};

function splitUnit(raw?: string): { value: string; unit: string } | null {
  const s = raw?.trim();
  if (!s) return null;
  const m = s.match(/^([\d\s.,]+?)\s*([^\d\s].*)?$/);
  if (!m) return { value: s, unit: "" };
  return { value: m[1].replace(/[\s,]/g, ""), unit: (m[2] ?? "").trim() };
}

export function modelMetrics(m: SpecsModel): ModelMetric[] {
  const rows: { label: string; raw?: string }[] = [
    { label: "Урт (мм)", raw: m.specs.length },
    { label: "Тэнхлэг хоорондын\nзай (мм)", raw: m.specs.wheelbase },
    { label: "Газраас тэнхлэг хүртэлх зай (мм)", raw: m.specs.groundClearance },
  ];
  return rows
    .map(({ label, raw }) => {
      const parsed = splitUnit(raw);
      return parsed ? { ...parsed, label } : null;
    })
    .filter((x): x is ModelMetric => x !== null);
}
