import { expect, test } from "vitest";
import { validateDetailsUpdate, workspaceAssetPath } from "@/lib/admin-model-fields";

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
