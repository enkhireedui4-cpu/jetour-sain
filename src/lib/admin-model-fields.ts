import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { AdminError } from "./admin-error";
import { bundledModelVideos } from "./model-media";

export const workspaceAssetPath = (value: string) =>
  /^\/(?![\/\\])[^\\\s]*$/.test(value) &&
  (!value.startsWith("/cms-media/") || /^\/cms-media\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value));

const image = z.string().max(2000).refine(workspaceAssetPath);
const slide = z.object({ image, imageMobile: image.optional(), caption: z.string().max(2000) }).passthrough();
const editedSpecs = z.record(z.string(), z.string().max(2000));
const film = z.strictObject({
  src: z.string(), srcMobile: z.string().optional(), poster: image.optional(), posterMobile: image.optional(),
  focus: z.enum(["top", "center", "bottom"]).optional(), label: z.string().max(2000).optional(),
}).refine(value => bundledModelVideos.some(asset => asset.kind === "film" && asset.src === value.src &&
  (value.srcMobile === undefined || asset.srcMobile === value.srcMobile)));
const video = z.strictObject({
  src: z.string(), poster: image.optional(), title: z.string().max(2000).optional(), caption: z.string().max(2000).optional(),
}).refine(value => bundledModelVideos.some(asset => asset.kind === "video" && asset.src === value.src));
const managedFields = z.object({
  cardImage: image, cardImageHidden: z.boolean(), heroImageHidden: z.boolean(), heroImageMobile: image, heroSlides: z.array(image).max(40),
  heroSlidesMobile: z.array(image.or(z.literal(""))).max(40),
  exteriorImagesOverride: z.array(image).max(40), specs: editedSpecs, film, video,
  brochure: z.string().max(2000).refine((value) => workspaceAssetPath(value) || /^https:\/\/[^\s]+$/.test(value)),
});
const managedShowcase = z.object({ hero: image, exterior: z.array(slide).max(40) });

function validateChanges(
  next: Record<string, unknown>, previous: Record<string, unknown>, allowed: Record<string, z.ZodType>,
) {
  for (const key of new Set([...Object.keys(next), ...Object.keys(previous)])) {
    if (isDeepStrictEqual(next[key], previous[key])) continue;
    if (!Object.hasOwn(allowed, key) || (next[key] !== undefined && !allowed[key].safeParse(next[key]).success)) {
      throw new AdminError(400, "Загварын мэдээллийг шалгана уу. " + key);
    }
  }
}

export function validateDetailsUpdate(nextRaw: string, previousRaw = "{}") {
  const next = JSON.parse(nextRaw) as Record<string, unknown>;
  const previous = JSON.parse(previousRaw) as Record<string, unknown>;
  const { showcase: nextShowcase, ...nextFields } = next;
  const { showcase: oldShowcase, ...oldFields } = previous;
  validateChanges(nextFields, oldFields, managedFields.shape);
  if (!isDeepStrictEqual(nextShowcase, oldShowcase)) {
    const to = z.record(z.string(), z.unknown()).safeParse(nextShowcase ?? {});
    const from = z.record(z.string(), z.unknown()).safeParse(oldShowcase ?? {});
    if (!to.success || !from.success) throw new AdminError(400, "Нүүр зураг, галерейн мэдээллийг шалгана уу.");
    validateChanges(to.data, from.data, managedShowcase.shape);
  }
}
