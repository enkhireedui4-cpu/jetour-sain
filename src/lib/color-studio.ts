function hexToRgb(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const h = hex.trim().replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbCss([r, g, b]: [number, number, number]) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function shade(hex: string, t: number) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const to = t >= 0 ? 255 : 0;
  const k = Math.abs(t);
  return rgbCss([
    rgb[0] + (to - rgb[0]) * k,
    rgb[1] + (to - rgb[1]) * k,
    rgb[2] + (to - rgb[2]) * k,
  ]);
}

function shadeRgb(
  [r, g, b]: [number, number, number],
  t: number
): [number, number, number] {
  const to = t >= 0 ? 255 : 0;
  const k = Math.abs(t);
  return [r + (to - r) * k, g + (to - g) * k, b + (to - b) * k];
}

function relLuminance([r, g, b]: [number, number, number]) {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function desaturateRgb(
  rgb: [number, number, number],
  amount: number
): [number, number, number] {
  const grey = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return [
    rgb[0] + (grey - rgb[0]) * amount,
    rgb[1] + (grey - rgb[1]) * amount,
    rgb[2] + (grey - rgb[2]) * amount,
  ];
}

const STUDIO_CENTER: [number, number, number] = [140, 145, 151];
const STUDIO_MID: [number, number, number] = [118, 123, 129];
const STUDIO_EDGE: [number, number, number] = [92, 96, 102];

const MAX_EDGE_LUMINANCE = 1.05 / 4.5 - 0.05;

export type StudioTone = {
  background: string;
  ink: string;
  muted: string;
  ring: string;
  swatchLine: string;
};

export function swatchGradient(hex: string) {
  return `linear-gradient(135deg, ${shade(hex, 0.18)}, ${shade(hex, -0.22)})`;
}

export const SWATCH_INSET =
  "inset 0 1px 1px rgba(255,255,255,0.55), inset 0 -2px 3px rgba(0,0,0,0.10)";

export function colorTone(hex?: string): StudioTone {
  const rgb = hexToRgb(hex) ?? [236, 237, 239];
  const base = desaturateRgb(rgb, 0.62);
  let center = shadeRgb(base, 0.26);
  let mid = base;
  let edge = shadeRgb(base, -0.14);

  if (relLuminance(edge) > MAX_EDGE_LUMINANCE) {
    center = STUDIO_CENTER;
    mid = STUDIO_MID;
    edge = STUDIO_EDGE;
  }

  return {
    background: `radial-gradient(125% 105% at 50% 38%, ${rgbCss(center)} 0%, ${rgbCss(
      mid
    )} 44%, ${rgbCss(edge)} 100%)`,
    ink: "#FFFFFF",
    muted: "rgba(255,255,255,0.80)",
    ring: "#FFFFFF",
    swatchLine: "rgba(255,255,255,0.38)",
  };
}
