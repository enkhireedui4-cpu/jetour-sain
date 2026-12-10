import type { SpinColor } from "@/components/jetour/spin-360";

/**
 * 360° гадна талын кадрууд — DB-ийн `spin360` байхгүй загварт кодоос.
 *
 * G700: jetourglobal.com/G700-ийн 3D танхимын кадрууд (1316×740 тунгалаг PNG,
 * 72 алхмаас сондгой 36 нь — сайт өөрөө `step: 2`-оор ашигладаг). Файл
 * `01, 03 … 71` → манайд `00 … 35` (10° алхам). Эргэлтийн чиглэл T2-тэй
 * ижил. Өнгөний нэрс нь албан ёсны 7 өнгө (сайтын `exteriorList`-ийн
 * дарааллаар); DB-ийн өнгөний жагсаалтад 6 нь бий.
 */
type Spin = { colors: SpinColor[]; startFrame?: number; title?: string; titleEn?: string };

const frames = (model: string, color: string, n = 36) =>
  Array.from({ length: n }, (_, i) => `/models/${model}/spin/${color}/${String(i).padStart(2, "0")}.webp`);

const SPIN: Record<string, Spin> = {
  g700: {
    // 00 — урд зүүн 3/4 өнцөг (jetourglobal-ын эхний харагдацтай ижил)
    startFrame: 0,
    colors: [
      { id: "white", name: "Цагаан", hex: "#F2F2F0", frames: frames("g700", "white") },
      { id: "silver", name: "Мөнгөлөг", hex: "#BCBDC1", frames: frames("g700", "silver") },
      { id: "silver_snow", name: "Мөнгөлөг саарал", hex: "#8A93A0", frames: frames("g700", "silver_snow") },
      { id: "black", name: "Хар", hex: "#1A1A1D", frames: frames("g700", "black") },
      { id: "blue", name: "Цэнхэр", hex: "#4A5C95", frames: frames("g700", "blue") },
      { id: "brown", name: "Бор", hex: "#A2947A", frames: frames("g700", "brown") },
      { id: "orange", name: "Улбар шар", hex: "#D5612C", frames: frames("g700", "orange") },
    ],
  },
};

export function modelSpinFallback(id: string): Spin | null {
  return SPIN[id] ?? null;
}
