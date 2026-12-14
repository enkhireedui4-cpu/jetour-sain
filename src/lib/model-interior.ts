export type InteriorTrim = {
  id: string;
  name: string;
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

const panoramaTrim = (model: string, id: string, name: string, swatch: string): InteriorTrim => ({
  id,
  name,
  swatch,
  small: `/models/${model}/interior/pano/${id}-2048.webp`,
  base: `/models/${model}/interior/pano/${id}-4096.webp`,
});

const twoTone = (accent: string, base = "#101112") =>
  `linear-gradient(135deg, ${base} 50%, ${accent} 50%)`;

const INTERIOR: Record<string, InteriorPano> = {
  t1: {
    trims: [
      panoramaTrim("t1", "black_green", "Хар / ногоон", twoTone("#647C6D")),
      panoramaTrim("t1", "black_grey", "Хар / саарал", twoTone("#A0A3A7")),
      panoramaTrim("t1", "black_orange", "Хар / улбар шар", twoTone("#C16A38")),
    ],
  },
  "t1-phev": {
    trims: [
      panoramaTrim("t1-phev", "black_green", "Хар / ногоон", twoTone("#83ADAF")),
      panoramaTrim("t1-phev", "black_grey", "Хар / саарал", twoTone("#EAEAEA")),
      panoramaTrim("t1-phev", "black_orange", "Хар / улбар шар", twoTone("#B54727")),
    ],
  },
  t2: {
    trims: [
      panoramaTrim("t2", "black_red", "Хар / улаан", twoTone("#FD0100")),
      panoramaTrim("t2", "brown", "Бор", "#D6A559"),
    ],
  },
  "t2-phev": {
    trims: [
      panoramaTrim("t2-phev", "black_red", "Хар / улаан", twoTone("#FD0100")),
      panoramaTrim("t2-phev", "blue_white", "Хөх / цагаан", twoTone("#EAEAEA", "#485780")),
      panoramaTrim("t2-phev", "green_orange", "Ногоон / улбар шар", twoTone("#CC4728", "#58908F")),
    ],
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
