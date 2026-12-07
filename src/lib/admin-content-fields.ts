import { z } from "zod";

export const contentKind = z.enum(["models", "news", "offers"]);
export type ContentKind = z.infer<typeof contentKind>;
export const recordId = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/).refine((value) => value !== "new");
export const revisionToken = z.uuid();

const text = z.string().max(2000);
const longText = z.string().max(100_000);
const name = z.string().max(200);
const price = z.string().max(100).nullable();
const image = text.refine((value) => !value || /^\/(?![\/\\])[^\\\s]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value));
const stringArray = z.array(text);
const specsArray = z.array(z.object({ label: text, value: text }));
const validatedJson = (schema: z.ZodType) => longText.refine((value) => {
  try { return schema.safeParse(JSON.parse(value)).success; } catch { return false; }
});

export const modelPayload = z.object({
  name, series: name, tagline: text, shortDesc: text, description: longText, longDescription: longText,
  heroImage: image, price, priceNote: price, startingPrice: price, status: text, accent: text,
  order: z.number().int().min(-1_000_000).max(1_000_000),
  detailsJson: validatedJson(z.record(z.string(), z.unknown())), published: z.boolean(),
});
export const newsPayload = z.object({
  slug: recordId, title: name, excerpt: text, content: longText, date: text,
  dateIso: z.union([z.iso.date(), z.literal("")]), image, tag: text, type: text, accent: text, published: z.boolean(),
});
export const offerPayload = z.object({
  modelId: text, modelName: text, poster: image, title: name, desc: text, date: text, body: validatedJson(stringArray),
  tagline: text, price, specsJson: validatedJson(specsArray), published: z.boolean(),
});

export const draftInput = z.object({
  payload: z.unknown(),
  baseUpdatedAt: z.iso.datetime().nullable(),
  version: revisionToken.nullable(),
});
