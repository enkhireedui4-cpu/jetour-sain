/**
 * Салоны 360° панорам — загвар бүрийн equirectangular (2:1) зураг.
 *
 * DB-ийн `spin360`-д биш, энд: панорам нь кодтой хамт ирдэг статик файл
 * (`public/models/<id>/interior/`), admin-аас засах агуулга биш. Ингэснээр
 * Neon-д импорт хийх шаардлагагүй.
 *
 * Хэмжээ: `small` — утас/жижиг тайз, `base` — ердийн, `large` — том дэлгэц
 * (≥8192 текстур). Нэгээс олон обивк байвал салон горимд сонголт гарна.
 *
 * Эх сурвалж:
 * · T2 — эх PNG (5504×3072)-ийг sharp-аар 2:1 болгон WebP.
 * · G700 — jetourglobal.com/G700-ийн krpano cube (l3, 2304px нүүр) хавтгайг
 *   нийлүүлж equirectangular болгосон. Зурагт рендер хийсэн студийн бүдэг
 *   «Magic ship» тэмдэг (дээвэр, зүүн дээд) эх файлд нь байгаа.
 */
export type InteriorTrim = {
  id: string;
  name: string;
  /** Сонголтын товчны дэвсгэр (CSS background) */
  swatch: string;
  small: string;
  base: string;
  large?: string;
};
export type InteriorPano = { trims: InteriorTrim[] };

const g700 = (id: string, name: string, accent: string): InteriorTrim => ({
  id,
  name,
  swatch: `linear-gradient(135deg, #101112 50%, ${accent} 50%)`,
  small: `/models/g700/interior/pano/${id}-2048.webp`,
  base: `/models/g700/interior/pano/${id}-4096.webp`,
  large: `/models/g700/interior/pano/${id}-6144.webp`,
});

const t1 = (id: string, name: string, accent: string): InteriorTrim => ({
  id,
  name,
  swatch: `linear-gradient(135deg, #101112 50%, ${accent} 50%)`,
  small: `/models/t1/interior/pano/${id}-2048.webp`,
  base: `/models/t1/interior/pano/${id}-4096.webp`,
});

const INTERIOR: Record<string, InteriorPano> = {
  t1: {
    trims: [
      t1("black_green", "Хар / ногоон", "#647C6D"),
      t1("black_grey", "Хар / саарал", "#A0A3A7"),
      t1("black_orange", "Хар / улбар шар", "#C16A38"),
    ],
  },
  t2: {
    trims: [{
      id: "black",
      name: "Хар",
      swatch: "#17181B",
      small: "/models/t2/interior/cabin-2048.webp",
      base: "/models/t2/interior/cabin-4096.webp",
      large: "/models/t2/interior/cabin-5504.webp",
    }],
  },
  g700: {
    trims: [
      g700("black_orange", "Хар / улбар шар", "#D4510B"),
      g700("black_beige", "Хар / шаргал", "#E2CEBB"),
      g700("black_red", "Хар / улаан", "#DE0000"),
    ],
  },
};

export function modelInteriorPano(id: string): InteriorPano | null {
  return INTERIOR[id] ?? null;
}
