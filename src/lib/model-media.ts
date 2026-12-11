/**
 * Загварын харагдац — нэг эх сурвалж.
 *
 * Navbar-ын mega menu болон нүүрийн загварын хэсэг хоёулаа эдгээрийг ашиглана
 * (өмнө нь navbar дотор дотоод map байсныг энд гаргаж, давхардлыг арилгав).
 *
 * `/menu/*.webp` нь загвар бүрийн ТУСДАА бэлтгэсэн, тунгалаг дэвсгэртэй
 * 800×480 хажуу талын зураг — цагаан дэвсгэр дээр тайралтгүй, бүтнээрээ
 * харагддаг тул configurator маягийн үзүүлэлтэд тохиромжтой.
 */

const MODEL_DISPLAY_ORDER = ["g700", "t1", "t1-phev", "t2", "t2-phev", "x70-plus", "x50", "x1"];

function modelDisplayRank(id: string): number {
  const rank = MODEL_DISPLAY_ORDER.indexOf(id);
  return rank === -1 ? MODEL_DISPLAY_ORDER.length : rank;
}

/** Нүүрийн сонгогч болон дээд цэсний дараалал. Шинэ загварууд араас нь орно. */
export function compareModelDisplayOrder(a: { id: string }, b: { id: string }): number {
  return modelDisplayRank(a.id) - modelDisplayRank(b.id);
}

/** id → тунгалаг cutout зураг */
const MODEL_CUTOUT: Record<string, string> = {
  "x70-plus": "/menu/x70-plus.webp",
  x50: "/menu/x50.webp",
  // x1-v2 — зураг сольсны дараа хөтөч/Next-ийн оптимизаторын кэш хуучин
  // зургийг үзүүлсээр байсан. Файлын нэр солиход URL солигдож, кэш тасарна.
  x1: "/menu/x1-v2.webp",
  t1: "/menu/t1.webp",
  t2: "/menu/t2.webp",
  g700: "/menu/g700.webp",
  "t1-phev": "/menu/t1-phev.webp",
  "t2-phev": "/menu/t2-phev.webp",
};

/**
 * id → нүүрийн загвар сонгогчийн хажуу талын зураг.
 *
 * `/menu/*.webp`-ээс ялгаатай нь машин кадраа бараг дүүрэн эзэлсэн (≈93%),
 * илүү өндөр нягтралтай тунгалаг PNG — configurator маягийн том дүрсэлхэд
 * тохирно. Загвар бүрийн кадрлалт ойролцоо тул `object-fit: contain` дээр
 * машинууд ижил хэмжээтэй харагдана.
 *
 * Файлуудыг `scripts/import-model-side-images.mjs` (+ X1-д
 * `scripts/normalize-x1-side.mjs`) оруулдаг.
 */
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

/** Тухайн загварт зориулсан хажуу талын зураг байгаа эсэх */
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

/**
 * id → загварын хуудасны толгойн бичлэг. Байвал `heroSlides`-ийн зургийн
 * слайдерын оронд гарна. Утас (720p) ба десктоп (1080p) тусдаа файлтай,
 * `.mp4` бүрийн хажууд `.webm` байна.
 */
const MODEL_HERO_VIDEO: Record<string, { src: string; srcMobile: string; poster: string; posterMobile: string }> = {
  g700: {
    src: "/models/g700/video/page.mp4",
    srcMobile: "/models/g700/video/page-mobile.mp4",
    poster: "/models/g700/video/page-poster.webp",
    posterMobile: "/models/g700/video/page-poster-mobile.webp",
  },
};

export function modelHeroVideo(id: string) {
  return MODEL_HERO_VIDEO[id] ?? null;
}

/** Цэс/showcase-д тавих зураг. Тусгай асет байхгүй бол hero рүү унана. */
export function modelCutout(m: MediaModel): string {
  return MODEL_CUTOUT[m.id] ?? m.heroImage;
}

export function modelCatalogImage(model: MediaModel, details: { cardImage?: string; cardImageHidden?: boolean }) {
  return details.cardImageHidden ? "" : details.cardImage || modelCutout(model);
}

/**
 * Навигацийн mega цэсэнд тавих зураг — нүүр хуудасны сонгогчийнхтой ИЖИЛ.
 *
 * `/menu/*.webp` биш `side.png`-ийг сонгосон шалтгаан:
 *   · Өнгө нь нүүртэй таарна (X70 Plus улаан, X1 саарал) — цэс, нүүр хоёр
 *     өөр машин үзүүлэхээ болино.
 *   · Машин кадраа ~93% эзэлдэг (menu-д ~55%). Цэсэнд зураг жижиг тул энэ нь
 *     чухал: ижил нүдэнд машин мэдэгдэхүйц том, тод харагдана.
 *   · Найман загвар БҮГД нэг гэр бүлийн асет болж, эгнээнд жигд сууна.
 *     Хоёрыг нь сольчихвол тэр хоёр нь бусдаасаа өөр өндөртэй болно.
 */
export function modelMenuImage(m: MediaModel): string {
  return MODEL_SIDE[m.id] ?? modelCutout(m);
}

/** Загвар сонгогчийн том хажуу зураг. Байхгүй бол цэсний cutout руу унана. */
export function modelSideImage(m: MediaModel): string {
  return MODEL_SIDE[m.id] ?? modelCutout(m);
}

/** Тоо + нэгжийг салгасан үзүүлэлт (том тоо, жижиг нэгж болж харагдана) */
export type ModelMetric = { value: string; unit: string; label: string };

type SpecsModel = {
  specs: { length?: string; wheelbase?: string; groundClearance?: string };
};

/** "4,397 мм" → { value: "4397", unit: "мм" }. Таарахгүй бол бүтнээр нь буцаана. */
function splitUnit(raw?: string): { value: string; unit: string } | null {
  const s = raw?.trim();
  if (!s) return null;
  const m = s.match(/^([\d\s.,]+?)\s*([^\d\s].*)?$/);
  if (!m) return { value: s, unit: "" };
  // Мянгатын таслал/зайг авна — загвар болгонд ижил хэлбэртэй харагдана
  return { value: m[1].replace(/[\s,]/g, ""), unit: (m[2] ?? "").trim() };
}

/**
 * Загварын гурван хэмжээст үзүүлэлт.
 *
 * Урт / Тэнхлэгийн зай / Газраас тэнхлэг хүртэлх зай — учир нь энэ гурав л
 * ЗАГВАР БҮРТ
 * баталгаатай байгаа. Өргөн/өндөр нь зөвхөн X50, G700-д бүртгэлтэй тул
 * бүх загварт нэгэн жигд харуулах боломжгүй (байхгүй утгыг зохиохгүй).
 * CMS-д өргөн/өндөр бүрэн орсон үед энэ жагсаалтыг сольж болно.
 *
 * Нэршил нь сайт бүхэлдээ нэг стандарттай: чадал → "Хөдөлгүүрийн чадал",
 * зүтгэх хүч → "Дээд зүтгэх хүч", клиренс → "Газраас тэнхлэг хүртэлх зай (мм)".
 */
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

