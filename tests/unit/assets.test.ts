import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BRAND_NAVIGATION } from "@/lib/brand-navigation";
import { modelInteriorPano } from "@/lib/model-interior";
import { modelHero } from "@/lib/model-media";
import { modelSpin } from "@/lib/model-spin";
import { modelWordmark } from "@/lib/model-wordmark";
import { spinFrameUrl } from "@/lib/spin-loader";

const ASSET = /["'`(](\/[\w\-./]+\.(?:webp|png|jpe?g|avif|svg|mp4|webm|pdf))/g;
const NOT_IN_PUBLIC = new Set(["/icon.png", "/apple-icon.png", "/catalogue/model.pdf"]);

const list = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/"));

const published = new Set(list("public").map((path) => path.slice("public".length)));
const missing = (paths: Iterable<string>) =>
  [...new Set(paths)].filter((path) => !published.has(path) && !NOT_IN_PUBLIC.has(path));
const literals = (text: string) => [...text.matchAll(ASSET)].map((match) => match[1]);
const content = readFileSync("db/content.json", "utf8");
const models: { id: string; detailsJson: string }[] = JSON.parse(content).carModels;

describe("public assets", () => {
  it("has every file named in the code", () => {
    const code = list("src").filter((path) => /\.(tsx?|css)$/.test(path));
    expect(missing(code.flatMap((path) => literals(readFileSync(path, "utf8"))))).toEqual([]);
  });

  it("has every file named in the content", () => {
    expect(missing(literals(content.replaceAll('\\"', '"')))).toEqual([]);
  });

  it.each(models.map((model) => [model.id, model] as const))("has every file built from the id %s", (id, model) => {
    const frames = modelSpin(id, JSON.parse(model.detailsJson).spin360)?.colors.flatMap((color) => color.frames) ?? [];
    const hero = modelHero(id);
    const paths = [
      ...frames,
      ...frames.map((frame) => spinFrameUrl(frame, true)),
      ...(modelInteriorPano(id)?.trims.flatMap(({ small, base, large }) => [small, base, large]) ?? []),
      hero?.still?.src, hero?.still?.srcMobile,
      hero?.video?.src, hero?.video?.srcMobile, hero?.video?.poster, hero?.video?.posterMobile,
      modelWordmark(id)?.src,
      `/models/${id}/matte.webp`,
    ];
    expect(missing(paths.filter((path): path is string => Boolean(path)))).toEqual([]);
  });

  it("has every brand logo", () => {
    expect(missing(BRAND_NAVIGATION.map((brand) => brand.logo))).toEqual([]);
  });
});
