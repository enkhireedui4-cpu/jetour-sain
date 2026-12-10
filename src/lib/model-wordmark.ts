/**
 * Загварын албан ёсны нэрийн тэмдэг (wordmark) — нүүрний загвар сонгогчид
 * машины АРД томоор гарна (jetourglobal.com-ын «vehicles» хэсгийн зарчим).
 *
 * Файлууд нь JETOUR-ын хар лого PNG (1161px өндөр)-оос тайрч, #17181B
 * өнгөөр, 440px өндөр lossless WebP болгосон. Бүгд ижил том үсгийн өндөртэй
 * тул `ar` (өргөн/өндөр) л ялгаатай — CSS нь урт нэрийг дэлгэцэнд багтаана.
 */
export type Wordmark = {
  src: string;
  w: number;
  h: number;
  ar: number;
  /** Дээврийн өндөр хайрцгийн ДООД ирмэгээс, машины өргөний хувиар
      (`public/models/<id>/side.webp`-ийн альфагаас хэмжсэн). Тэмдэг нь
      дээврээс 0.05×өргөн ДЭЭР эхэлнэ — jetourglobal-ын title/car.png-ийн
      харьцаа (дээвэр 0.045–0.054, үсгийн өндөр 0.15–0.16). */
  roof: number;
  /** T1/T2-оос бусад нь арай жижиг, дээшээ (CSS: `[data-size="compact"]`) —
      урт нэр/намхан кузовтой тул дээвэр үсгийн ихэнхийг халхалдаг байв. */
  compact: boolean;
};

const mark = (id: string, w: number, roof: number, compact = true): Wordmark => ({
  src: `/wordmarks/${id}.webp`,
  w,
  h: 440,
  ar: w / 440,
  roof,
  compact,
});

const WORDMARK: Record<string, Wordmark> = {
  "x70-plus": mark("x70-plus", 4746, 0.314),
  x50: mark("x50", 2728, 0.331),
  x1: mark("x1", 1226, 0.318),
  t1: mark("t1", 893, 0.341, false),
  "t1-phev": mark("t1-phev", 2516, 0.335),
  t2: mark("t2", 941, 0.341, false),
  "t2-phev": mark("t2-phev", 2566, 0.341),
  g700: mark("g700", 2492, 0.344),
};

export function modelWordmark(id: string): Wordmark | null {
  return WORDMARK[id] ?? null;
}
