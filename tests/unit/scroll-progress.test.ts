import { describe, expect, it } from "vitest";
import { scrollProgress } from "@/lib/scroll-progress";

describe("scrollProgress", () => {
  it("tracks an element leaving through the top of the viewport", () => {
    expect(scrollProgress("leaving", 0, 800, 900)).toBe(0);
    expect(scrollProgress("leaving", -400, 800, 900)).toBe(0.5);
    expect(scrollProgress("leaving", -800, 800, 900)).toBe(1);
  });

  it("tracks an element crossing the whole viewport", () => {
    expect(scrollProgress("crossing", 900, 300, 900)).toBe(0);
    expect(scrollProgress("crossing", 300, 300, 900)).toBe(0.5);
    expect(scrollProgress("crossing", -300, 300, 900)).toBe(1);
  });

  it("stays between 0 and 1, even before layout", () => {
    expect(scrollProgress("leaving", 200, 800, 900)).toBe(0);
    expect(scrollProgress("crossing", -5000, 300, 900)).toBe(1);
    expect(scrollProgress("leaving", 0, 0, 0)).toBe(0);
  });
});
