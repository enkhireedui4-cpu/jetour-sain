import { expect, test } from "vitest";
import { validateDetailsUpdate, workspaceAssetPath } from "@/lib/admin-model-fields";
import { modelCatalogImage, modelExteriorImages, modelHeroImage, removeModelHeroSlide, setModelMobileSlide } from "@/lib/model-media";

test("preserves existing advanced data while editing the gallery used by public model pages", () => {
  const saved = { variants: [{ powertrain: "PHEV" }], heroSlides: ["/first.webp"],
    showcase: { interior: [], exterior: [{ image: "/original.webp", caption: "Original" }] } };
  const next = { ...saved, heroSlides: ["/replacement.webp"],
    showcase: { ...saved.showcase, exterior: [{ image: "/another.webp", caption: "" }, ...saved.showcase.exterior] } };
  expect(() => validateDetailsUpdate(JSON.stringify(next), JSON.stringify(saved))).not.toThrow();
});

test("rejects new nested values that would break the public renderer", () => {
  expect(() => validateDetailsUpdate('{"variants":{"powertrain":"PHEV"}}')).toThrow();
  expect(() => validateDetailsUpdate('{"showcase":{"exterior":[null]}}')).toThrow();
  expect(() => validateDetailsUpdate('{"heroSlides":["https://external.invalid/photo.webp"]}')).toThrow();
});

test("requires canonical managed asset references", () => {
  const path = "/cms-media/79fb7fd0-b400-4432-8d81-485f2603ec8c";
  expect(workspaceAssetPath(path)).toBe(true);
  expect(workspaceAssetPath(path + "?v=2")).toBe(false);
  expect(workspaceAssetPath("//external.invalid/photo.webp")).toBe(false);
});

test("resolves the same default media for the editor and public model page", () => {
  const defaults = { colorImages: [{ image: "/paint.webp" }], galleryImages: ["/gallery.webp"] };
  expect(modelHeroImage(defaults, "/fallback.webp")).toBe("/paint.webp");
  expect(modelHeroImage({ ...defaults, showcase: { hero: "/cover.webp" } }, "/fallback.webp")).toBe("/cover.webp");
  expect(modelExteriorImages(defaults, ["/original.webp"])).toEqual(["/paint.webp"]);
  expect(modelExteriorImages({ ...defaults, exteriorImagesOverride: [] }, ["/original.webp"])).toEqual([]);
  const model = { id: "x1", heroImage: "/fallback.webp" };
  expect(modelCatalogImage(model, {})).toBe("/menu/x1-v2.webp");
  expect(modelCatalogImage(model, { cardImageHidden: true })).toBe("");
});

test("removing a hero slide keeps its other phone crops lined up", () => {
  const details = { heroSlides: ["/first.webp", "/second.webp", "/third.webp"], heroSlidesMobile: ["/first-tall.webp", "", "/third-tall.webp"] };
  const removed = removeModelHeroSlide(details, 1);
  expect(removed.heroSlides).toEqual(["/first.webp", "/third.webp"]);
  expect(removed.heroSlidesMobile).toEqual(["/first-tall.webp", "/third-tall.webp"]);
  expect(setModelMobileSlide(removeModelHeroSlide(removed, 0), 0, "").heroSlidesMobile).toEqual([]);
  expect(removeModelHeroSlide({ heroSlides: ["/last.webp"] }, 0).heroImageHidden).toBe(true);
});

test("accepts bundled promo replacements and removals while rejecting unapproved player sources", () => {
  const before = { film: { src: "/models/x1/video/film.mp4", focus: "bottom" } };
  const film = { src: "/models/x70-plus/video/film-desktop.mp4", srcMobile: "/models/x70-plus/video/film-mobile.mp4" };
  const video = { src: "/models/g700/video/tankturn-full.mp4", title: "Танк эргэлт" };
  expect(() => validateDetailsUpdate(JSON.stringify({ film, video }), JSON.stringify(before))).not.toThrow();
  expect(() => validateDetailsUpdate("{}", JSON.stringify(before))).not.toThrow();
  expect(() => validateDetailsUpdate('{"film":{"src":"/unapproved.mp4"}}')).toThrow();
});
