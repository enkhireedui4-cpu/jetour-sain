export type WheelAnchor = {
  image: string;
  wPct: number;
  hPct: number;
  front: { xPct: number; yPct: number };
  rear: { xPct: number; yPct: number };
};

export const WHEEL_ANCHORS: Record<string, WheelAnchor> = {
  "x70-plus": {
    image: "/models/x70-plus/wheel.webp",
    wPct: 12.668,
    hPct: 41.284,
    front: { xPct: 25.624, yPct: 71.101 },
    rear: { xPct: 71.689, yPct: 72.018 },
  },
  x50: {
    image: "/models/x50/wheel.webp",
    wPct: 13.532,
    hPct: 40,
    front: { xPct: 26.344, yPct: 72.174 },
    rear: { xPct: 75, yPct: 72.174 },
  },
  x1: {
    image: "/models/x1/wheel.webp",
    wPct: 13.244,
    hPct: 41.566,
    front: { xPct: 27.063, yPct: 68.675 },
    rear: { xPct: 73.129, yPct: 68.675 },
  },
  t1: {
    image: "/models/t1/wheel.webp",
    wPct: 13.38,
    hPct: 39.274,
    front: { xPct: 23.992, yPct: 72.676 },
    rear: { xPct: 72.217, yPct: 72.676 },
  },
  t2: {
    image: "/models/t2/wheel.webp",
    wPct: 12.668,
    hPct: 37.183,
    front: { xPct: 23.896, yPct: 72.676 },
    rear: { xPct: 71.113, yPct: 72.676 },
  },
  "t1-phev": {
    image: "/models/t1-phev/wheel.webp",
    wPct: 13.333,
    hPct: 34.286,
    front: { xPct: 25.278, yPct: 76.429 },
    rear: { xPct: 73.333, yPct: 76.429 },
  },
  g700: {
    image: "/models/g700/wheel.webp",
    wPct: 13.333,
    hPct: 34.286,
    front: { xPct: 23.102, yPct: 76.31 },
    rear: { xPct: 69.861, yPct: 76.31 },
  },
  "t2-phev": {
    image: "/models/t2-phev/wheel.webp",
    wPct: 12.797,
    hPct: 37.561,
    front: { xPct: 22.697, yPct: 71.549 },
    rear: { xPct: 70.393, yPct: 71.549 },
  },
};

export const CAR_IMAGE_RATIO: Record<string, number> = {
  "x70-plus": 1042 / 327,
  x50: 1042 / 345,
  t1: 1042 / 355,
  t2: 1042 / 355,
  "t1-phev": 1080 / 420,
  g700: 1080 / 420,
  "t2-phev": 1042 / 355,
};
