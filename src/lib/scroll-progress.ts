export type ScrollRange = "leaving" | "crossing";

export function scrollProgress(range: ScrollRange, top: number, height: number, viewport: number): number {
  const travelled = range === "leaving" ? -top : viewport - top;
  const distance = range === "leaving" ? height : viewport + height;
  if (distance <= 0) return 0;
  return Math.min(1, Math.max(0, travelled / distance));
}
