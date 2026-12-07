import sharp from "sharp";

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ADMIN_IMAGE_PATH = "/cms-media/";
export const ADMIN_IMAGE_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export async function convertAdminImage(bytes: Uint8Array): Promise<Buffer> {
  if (!bytes.length || bytes.length > MAX_IMAGE_UPLOAD_BYTES) throw new Error("Image size");
  const input = sharp(bytes, { limitInputPixels: 25_000_000 });
  const { format, pages, width, height } = await input.metadata();
  if (!format || !["jpeg", "png", "webp"].includes(format) || (pages && pages > 1) || !width || !height) {
    throw new Error("Unsupported image");
  }
  return input.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 }).toBuffer();
}

export function referencedAdminImages(payload: Record<string, unknown>): string[] {
  const ids = new Set<string>();
  function visit(value: unknown) {
    if (typeof value === "string" && value.startsWith(ADMIN_IMAGE_PATH)) {
      const id = value.slice(ADMIN_IMAGE_PATH.length).split(/[?#]/, 1)[0];
      if (ADMIN_IMAGE_ID.test(id)) ids.add(id);
    } else if (value && typeof value === "object") {
      for (const child of Object.values(value)) visit(child);
    }
  }
  visit(payload);
  if (typeof payload.detailsJson === "string") visit(JSON.parse(payload.detailsJson));
  return [...ids];
}
