/**
 * Салоны 360° панорам — загвар бүрийн equirectangular (2:1) зураг.
 *
 * DB-ийн `spin360`-д биш, энд: панорам нь кодтой хамт ирдэг статик файл
 * (`public/models/<id>/interior/`), admin-аас засах агуулга биш. Ингэснээр
 * Neon-д импорт хийх шаардлагагүй.
 *
 * Файлуудыг эх PNG-ээс sharp-аар 2:1 болгон WebP-д хөрвүүлсэн:
 * `small` — утас/жижиг тайз, `base` — ердийн, `large` — том дэлгэц (≥8192 текстур).
 */
export type InteriorPano = { small: string; base: string; large?: string };

const INTERIOR: Record<string, InteriorPano> = {
  t2: {
    small: "/models/t2/interior/cabin-2048.webp",
    base: "/models/t2/interior/cabin-4096.webp",
    large: "/models/t2/interior/cabin-5504.webp",
  },
};

export function modelInteriorPano(id: string): InteriorPano | null {
  return INTERIOR[id] ?? null;
}
