export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function framesToAdvance(accumulatedPx: number, pxPerFrame: number): number {
  if (!Number.isFinite(pxPerFrame) || pxPerFrame <= 0) return 0;
  const n = Math.trunc(accumulatedPx / pxPerFrame);
  return n === 0 ? 0 : n;
}

export function pxPerFrameFor(containerWidth: number, total: number): number {
  if (total <= 0) return 16;
  return Math.max(6, (containerWidth * 0.55) / total);
}
