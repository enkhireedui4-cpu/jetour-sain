import { db } from "./db";
import { consumeRateLimit } from "./rate-limit";
import { AdminError } from "./admin-error";
import { readAdminBody } from "./admin-http";
import { ADMIN_IMAGE_PATH, convertAdminImage, MAX_IMAGE_UPLOAD_BYTES } from "./admin-image";
import type { WorkspaceSite } from "./workspace-access";

export async function storeAdminImage(request: Request, actor: string, site: WorkspaceSite = "jetour") {
  const limit = await consumeRateLimit("admin-upload", actor, 80, 3600000);
  if (!limit.allowed) throw new AdminError(429, "Зураг байршуулах хязгаарт хүрлээ. Түр хүлээнэ үү.");
  const bytes = await readAdminBody(request, MAX_IMAGE_UPLOAD_BYTES);
  const image = await convertAdminImage(bytes).catch(() => {
    throw new AdminError(415, "4 МБ хүртэлх JPEG, PNG эсвэл WebP зураг сонгоно уу.");
  });
  if (image.byteLength > MAX_IMAGE_UPLOAD_BYTES) throw new AdminError(413, "Жижиг хэмжээтэй зураг сонгоно уу.");
  const saved = await db.adminImage.create({ data: { actor, site, bytes: new Uint8Array(image) }, select: { id: true } });
  return ADMIN_IMAGE_PATH + saved.id;
}
