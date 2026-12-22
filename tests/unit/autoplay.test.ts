import { describe, expect, it } from "vitest";
import { bestKbps, shouldAutoplay } from "@/lib/autoplay";

const fast = [{ bytes: 64_000, ms: 100 }];
const slow = [{ bytes: 64_000, ms: 700 }, { bytes: 74_000, ms: 2400 }];
const good = { reducedMotion: false, transfers: fast };

describe("shouldAutoplay", () => {
  it("plays on a normal connection", () => {
    expect(shouldAutoplay(good)).toBe(true);
    expect(shouldAutoplay({ ...good, effectiveType: "4g", saveData: false })).toBe(true);
  });

  it("does not judge a 3g label alone, because distant servers also report it", () => {
    expect(shouldAutoplay({ ...good, effectiveType: "3g" })).toBe(true);
  });

  it("is not fooled by one slow file on a fast connection", () => {
    expect(shouldAutoplay({ ...good, transfers: [...slow, ...fast] })).toBe(true);
  });

  it("plays when everything came from the cache", () => {
    expect(bestKbps([{ bytes: 0, ms: 0 }, { bytes: 900, ms: 300 }])).toBeNull();
    expect(shouldAutoplay({ ...good, transfers: [] })).toBe(true);
  });

  it.each([
    ["reduced motion", { reducedMotion: true }],
    ["data saver", { saveData: true }],
    ["2g", { effectiveType: "2g" }],
    ["slow-2g", { effectiveType: "slow-2g" }],
    ["a slow connection", { transfers: slow }],
  ])("keeps the still image for %s", (_name, change) => {
    expect(shouldAutoplay({ ...good, ...change })).toBe(false);
  });
});
