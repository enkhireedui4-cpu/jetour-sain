export type NumericMetric = { n: number; decimals: number };

export function parseMetric(raw: string): NumericMetric | null {
  const s = raw.trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  const dot = s.indexOf(".");
  return { n, decimals: dot === -1 ? 0 : s.length - dot - 1 };
}

export function smootherstep(t: number): number {
  const x = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function metricFrame(
  from: NumericMetric,
  to: NumericMetric,
  progress: number
): string {
  const v = from.n + (to.n - from.n) * smootherstep(progress);
  return v.toFixed(to.decimals);
}

export function metricDirection(from: string, to: string): -1 | 0 | 1 {
  const a = parseMetric(from);
  const b = parseMetric(to);
  if (!a || !b || a.n === b.n) return 0;
  return b.n > a.n ? 1 : -1;
}
