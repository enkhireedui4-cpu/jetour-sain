export type Transfer = { bytes: number; ms: number };

export type Network = {
  reducedMotion: boolean;
  saveData?: boolean;
  effectiveType?: string;
  transfers: Transfer[];
};

const MIN_KBPS = 1000;
const MIN_SAMPLE_BYTES = 20_000;

export function bestKbps(transfers: Transfer[]): number | null {
  const samples = transfers.filter(({ bytes, ms }) => bytes >= MIN_SAMPLE_BYTES && ms > 0);
  return samples.length ? Math.max(...samples.map(({ bytes, ms }) => (bytes * 8) / ms)) : null;
}

export function shouldAutoplay({ reducedMotion, saveData, effectiveType = "", transfers }: Network): boolean {
  return !reducedMotion && !saveData && !effectiveType.includes("2g") && (bestKbps(transfers) ?? MIN_KBPS) >= MIN_KBPS;
}
