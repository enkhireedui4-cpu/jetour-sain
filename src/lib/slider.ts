export function cyclicOffset(i: number, base: number, total: number): number {
  if (total <= 0) return 0;
  let off = ((i - base) % total + total) % total; // 0 … total-1
  if (off > total / 2) off -= total;
  return off;
}

export function slideJumped(i: number, from: number, to: number, total: number): boolean {
  return Math.abs(cyclicOffset(i, to, total) - cyclicOffset(i, from, total)) > 1;
}

export function arrowKeyNav(handlers: {
  next: () => void;
  prev: () => void;
  first?: () => void;
  last?: () => void;
}) {
  const byKey: Record<string, (() => void) | undefined> = {
    ArrowRight: handlers.next,
    ArrowLeft: handlers.prev,
    Home: handlers.first,
    End: handlers.last,
  };
  return (e: { key: string; preventDefault: () => void }) => {
    const run = byKey[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };
}
