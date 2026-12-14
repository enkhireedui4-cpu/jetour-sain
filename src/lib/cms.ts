import { cache } from "react";
import { db } from "@/lib/db";
import type { JetourModel, ModelFeature, ModelSpec, SpecialOffer } from "@/lib/jetour-data";
import type { NewsArticle } from "@/lib/branches";

export type VehicleVariant = {
  id: string;
  name: string;
  powertrain: string; // "Бензин" | "Хайбрид" | "PHEV" | "Цахилгаан"
  status?: "available" | "coming-soon";
  startingPrice?: string;
  priceNote?: string;
  tagline?: string;
  specs?: Partial<{
    engine: string;
    power: string;
    torque: string;
    fuel: string;
    drivetrain: string;
    transmission: string;
    range: string;
    topSpeed: string;
    battery: string;
    charging: string;
  }>;
  highlights?: { label: string; value: string }[];
  loanTerms?: CarModelDetails["loanTerms"];
};

export type ShowcaseSlide = {
  image: string;
  caption: string;
  imageMobile?: string;
};

export type ModelSectionItem = {
  image: string;
  imageMobile?: string;
  title?: string;
  text?: string;
  alt?: string;
  label?: string;
};

export type ModelSection = {
  id: string;
  kind: "spread" | "strip" | "band" | "stage" | "peek";
  slot: "after-exterior" | "after-interior";
  title?: string;
  subtitle?: string;
  aspect?: { wide?: number; narrow?: number };
  fitViewport?: boolean;
  stripLayout?: "editorial";
  items: ModelSectionItem[];
};

export type CarModelDetails = {
  variants?: VehicleVariant[];
  sections?: ModelSection[];
  colorImages?: { name: string; hex: string; image: string; en?: string }[];
  colorTransparent?: boolean;
  colorStudioPro?: boolean;
  colorPickerCompact?: boolean;
  interiorEditorial?: boolean;
  interiorStory?: {
    title: string;
    lead: string;
    features: {
      image: string;
      objectPosition?: string;
      title: string;
      text: string;
      chips?: { value: string; label: string }[];
      wide?: boolean;
    }[];
  };
  premiumFeatures?: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    features: {
      id: string;
      eyebrow?: string;
      title: string;
      description: string;
      image: string;
      alt: string;
      objectPosition?: string;
    }[];
  };
  showcaseTitles?: { exterior?: string; interior?: string };
  showcaseSubtitles?: { exterior?: string; interior?: string };
  spin360?: {
    colors: { id: string; name: string; nameEn?: string; hex: string; frames: string[] }[];
    startFrame?: number;
    title?: string;
    titleEn?: string;
  };
  galleryImages?: string[];
  cardImage?: string;
  cardImageHidden?: boolean;
  heroImageHidden?: boolean;
  technologyHighlights?: {
    id: string;
    title: string;
    description: string;
    image: string;
    alt: string;
  }[];
  techHighlights?: { image: string; title: string; caption: string }[];
  interiorHighlights?: { image: string; title: string; caption: string }[];
  qualityHighlights?: { image: string; title: string; caption: string }[];
  safetyHighlights?: { image: string; title: string; caption: string }[];
  exteriorImagesOverride?: string[];
  heroSlides?: string[];
  heroSlidesMobile?: string[];
  heroMobileAspect?: string;
  showcase?: {
    hero?: string;
    exterior: ShowcaseSlide[];
    interior: ShowcaseSlide[];
  };
  mosaic?: string[];
  video?: { src: string; poster?: string; title?: string; caption?: string };
  heroMobileText?: boolean;
  film?: {
    src: string;
    srcMobile?: string;
    poster?: string;
    posterMobile?: string;
    focus?: "top" | "center" | "bottom";
    label?: string;
  };
  specGroups?: { title: string; rows: { label: string; value: string }[] }[];
  featureGroups?: { icon: string; title: string; items: string[] }[];
  winterFeatures?: string[];
  loanTerms?: {
    downPayments: { percent: string; amount: string }[];
    bank: { term: string; rate: string; payments: string[] }[];
    nbfiNote?: string;
  };
  brochure?: string;
  heroCover?: boolean;
  heroZoom?: boolean;
  heroImageMobile?: string;
  specsImage?: string;
  preOrder?: boolean;
};

export type CoreCarModelDetails = {
  exteriorImages: string[];
  interiorImages: string[];
  gallery: string[];
  specs: ModelSpec;
  exteriorFeatures: ModelFeature[];
  interiorFeatures: ModelFeature[];
  safety: string[];
  highlights: { label: string; value: string }[];
};

export type CmsCarModel = JetourModel & {
  order: number;
  published: boolean;
  details: CarModelDetails;
};

function emptySpecs(): ModelSpec {
  return {
    engine: "",
    power: "",
    torque: "",
    transmission: "",
    drivetrain: "",
    seats: "",
    length: "",
    wheelbase: "",
    groundClearance: "",
    topSpeed: "",
    fuel: "",
  };
}

export function parseDetailsJson(raw: string): CoreCarModelDetails & CarModelDetails {
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(raw || "{}");
  } catch {
    parsed = {};
  }
  return {
    exteriorImages: (parsed.exteriorImages as string[]) ?? [],
    interiorImages: (parsed.interiorImages as string[]) ?? [],
    gallery: (parsed.gallery as string[]) ?? [],
    specs: (parsed.specs as ModelSpec) ?? emptySpecs(),
    exteriorFeatures: (parsed.exteriorFeatures as ModelFeature[]) ?? [],
    interiorFeatures: (parsed.interiorFeatures as ModelFeature[]) ?? [],
    safety: (parsed.safety as string[]) ?? [],
    highlights: (parsed.highlights as { label: string; value: string }[]) ?? [],
    variants: parsed.variants as CarModelDetails["variants"],
    sections: parsed.sections as CarModelDetails["sections"],
    colorImages: parsed.colorImages as CarModelDetails["colorImages"],
    colorTransparent: parsed.colorTransparent as CarModelDetails["colorTransparent"],
    colorPickerCompact: parsed.colorPickerCompact as CarModelDetails["colorPickerCompact"],
    colorStudioPro: parsed.colorStudioPro as CarModelDetails["colorStudioPro"],
    interiorStory: parsed.interiorStory as CarModelDetails["interiorStory"],
    interiorEditorial: parsed.interiorEditorial as CarModelDetails["interiorEditorial"],
    premiumFeatures: parsed.premiumFeatures as CarModelDetails["premiumFeatures"],
    showcaseTitles: parsed.showcaseTitles as CarModelDetails["showcaseTitles"],
    showcaseSubtitles: parsed.showcaseSubtitles as CarModelDetails["showcaseSubtitles"],
    spin360: parsed.spin360 as CarModelDetails["spin360"],
    galleryImages: parsed.galleryImages as CarModelDetails["galleryImages"],
    cardImage: parsed.cardImage as CarModelDetails["cardImage"],
    cardImageHidden: parsed.cardImageHidden as CarModelDetails["cardImageHidden"],
    heroImageHidden: parsed.heroImageHidden as CarModelDetails["heroImageHidden"],
    technologyHighlights: parsed.technologyHighlights as CarModelDetails["technologyHighlights"],
    techHighlights: parsed.techHighlights as CarModelDetails["techHighlights"],
    interiorHighlights: parsed.interiorHighlights as CarModelDetails["interiorHighlights"],
    qualityHighlights: parsed.qualityHighlights as CarModelDetails["qualityHighlights"],
    safetyHighlights: parsed.safetyHighlights as CarModelDetails["safetyHighlights"],
    exteriorImagesOverride: parsed.exteriorImagesOverride as CarModelDetails["exteriorImagesOverride"],
    heroSlides: parsed.heroSlides as CarModelDetails["heroSlides"],
    heroSlidesMobile: parsed.heroSlidesMobile as CarModelDetails["heroSlidesMobile"],
    heroMobileAspect: parsed.heroMobileAspect as CarModelDetails["heroMobileAspect"],
    showcase: parsed.showcase as CarModelDetails["showcase"],
    mosaic: parsed.mosaic as CarModelDetails["mosaic"],
    video: parsed.video as CarModelDetails["video"],
    film: parsed.film as CarModelDetails["film"],
    heroMobileText: parsed.heroMobileText as CarModelDetails["heroMobileText"],
    specGroups: parsed.specGroups as CarModelDetails["specGroups"],
    featureGroups: parsed.featureGroups as CarModelDetails["featureGroups"],
    winterFeatures: parsed.winterFeatures as CarModelDetails["winterFeatures"],
    loanTerms: parsed.loanTerms as CarModelDetails["loanTerms"],
    brochure: parsed.brochure as CarModelDetails["brochure"],
    heroCover: parsed.heroCover as CarModelDetails["heroCover"],
    heroZoom: parsed.heroZoom as CarModelDetails["heroZoom"],
    heroImageMobile: parsed.heroImageMobile as CarModelDetails["heroImageMobile"],
    specsImage: parsed.specsImage as CarModelDetails["specsImage"],
    preOrder: parsed.preOrder as CarModelDetails["preOrder"],
  };
}

type CarModelRow = {
  id: string;
  name: string;
  series: string;
  tagline: string;
  shortDesc: string;
  description: string;
  longDescription: string;
  heroImage: string;
  price: string | null;
  priceNote: string | null;
  startingPrice: string | null;
  status: string;
  accent: string;
  order: number;
  detailsJson: string;
  published: boolean;
};

export function shapeCarModel(row: CarModelRow): CmsCarModel {
  const details = parseDetailsJson(row.detailsJson);
  const {
    exteriorImages,
    interiorImages,
    gallery,
    specs,
    exteriorFeatures,
    interiorFeatures,
    safety,
    highlights,
    ...extra
  } = details;

  return {
    id: row.id,
    name: row.name,
    series: row.series,
    tagline: row.tagline,
    shortDesc: row.shortDesc,
    description: row.description,
    longDescription: row.longDescription,
    heroImage: row.heroImage,
    exteriorImages,
    interiorImages,
    gallery,
    price: normalizeCurrencySpacing(row.price),
    priceNote: normalizeCurrencySpacing(row.priceNote ?? undefined),
    startingPrice: normalizeCurrencySpacing(row.startingPrice ?? undefined),
    status: (row.status as JetourModel["status"]) ?? "available",
    specs,
    exteriorFeatures,
    interiorFeatures,
    safety,
    highlights,
    accent: (row.accent as JetourModel["accent"]) ?? "red",
    order: row.order,
    published: row.published,
    details: extra,
  };
}

function normalizeCurrencySpacing<T extends string | null | undefined>(value: T): T {
  if (typeof value !== "string") return value;
  return value.replace(/\s+/g, " ").replace(/(\S)\s*₮/g, "$1 ₮").trim() as T;
}

export const getAllCarModels = cache(async (): Promise<CmsCarModel[]> => {
  const rows = await db.carModel.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
  });
  return rows.map(shapeCarModel);
});

export const getCarModelById = cache(async (id: string): Promise<CmsCarModel | null> => {
  const row = await db.carModel.findUnique({ where: { id } });
  if (!row || !row.published) return null;
  return shapeCarModel(row);
});

type NewsRow = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  dateIso: string;
  image: string;
  tag: string;
  type: string;
  accent: string;
};

export function shapeNews(row: NewsRow): NewsArticle {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    date: row.date,
    dateIso: row.dateIso,
    image: row.image || "/logos/jetour-black.png",
    tag: row.tag,
    type: row.type as NewsArticle["type"],
    accent: row.accent as NewsArticle["accent"],
  };
}

export const getAllNews = cache(async (): Promise<NewsArticle[]> => {
  const rows = await db.newsArticle.findMany({
    where: { published: true },
    orderBy: { dateIso: "desc" },
  });
  return rows.map(shapeNews);
});

export const getNewsBySlug = cache(async (slug: string): Promise<NewsArticle | null> => {
  const row = await db.newsArticle.findUnique({ where: { slug } });
  if (!row || !row.published) return null;
  return shapeNews(row);
});

type PromotionRow = {
  id: string;
  modelId: string;
  modelName: string;
  poster: string;
  title: string;
  desc: string;
  date: string;
  body: string;
  tagline: string;
  price: string | null;
  specsJson: string;
};

export function shapePromotion(row: PromotionRow): SpecialOffer {
  let body: string[] = [];
  let specs: { label: string; value: string }[] | undefined;
  try {
    body = JSON.parse(row.body || "[]");
  } catch {
    body = [];
  }
  try {
    specs = JSON.parse(row.specsJson || "[]");
  } catch {
    specs = [];
  }
  return {
    id: row.id,
    modelId: row.modelId,
    modelName: row.modelName,
    poster: row.poster || "/logos/jetour-white.png",
    title: row.title,
    desc: row.desc,
    date: row.date,
    body,
    tagline: row.tagline,
    price: normalizeCurrencySpacing(row.price ?? undefined),
    specs,
  };
}

export const getAllPromotions = cache(async (): Promise<SpecialOffer[]> => {
  const rows = await db.promotion.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(shapePromotion);
});

export const getPromotionById = cache(async (id: string): Promise<SpecialOffer | null> => {
  const row = await db.promotion.findUnique({ where: { id } });
  if (!row || !row.published) return null;
  return shapePromotion(row);
});
