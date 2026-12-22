import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import config from "../../next.config";

const build = resolve(".next/server/app");

describe("public files on the server", () => {
  it("knows posters and brochures without having the folder", async () => {
    const { env } = await config();
    vi.stubGlobal("process", { env, cwd: () => "/server-without-public" });
    const { hasPublicFile, publicImageSize } = await import("@/lib/public-files");
    vi.unstubAllGlobals();

    expect(publicImageSize("/offers/x1-offer.webp")).toEqual({ width: 1920, height: 1286 });
    expect(publicImageSize("/logos/jetour-white.png")).toEqual({ width: expect.any(Number), height: expect.any(Number) });
    expect(publicImageSize("/offers/missing.webp")).toBeNull();
    expect(publicImageSize("/brochures/t1.pdf")).toBeNull();
    expect(hasPublicFile("/brochures/t1.pdf")).toBe(true);
    expect(hasPublicFile("/brochures/missing.pdf")).toBe(false);
    expect(hasPublicFile("/brochures")).toBe(false);
  });

  it.skipIf(!existsSync(build))("never packs the folder into a built server function", () => {
    const packed = readdirSync(build, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".nft.json"))
      .filter((file) => {
        const { files } = JSON.parse(readFileSync(resolve(build, file), "utf8")) as { files: string[] };
        return files.some((path) => !relative("public", resolve(build, dirname(file), path)).startsWith(".."));
      });
    expect(packed).toEqual([]);
  });

  it("offers a picture in few enough sizes that 300 of them in both formats fit Vercel's 5,000 a month", async () => {
    const { deviceSizes = [], imageSizes = [], formats = [] } = (await config()).images ?? {};
    expect(300 * new Set([...deviceSizes, ...imageSizes]).size * formats.length).toBeLessThan(5000);
  });
});
