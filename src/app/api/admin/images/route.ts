import { requireAdminSession } from "@/lib/admin-guard";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminBody, rejectCrossOrigin } from "@/lib/admin-http";
import { ADMIN_IMAGE_PATH, convertAdminImage, MAX_IMAGE_UPLOAD_BYTES } from "@/lib/admin-image";
import { db } from "@/lib/db";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const { error, session } = await requireAdminSession();
  if (error) return error;
  try {
    rejectCrossOrigin(request);
    const actor = session.user?.name ?? "admin";
    const limit = await consumeRateLimit("admin-upload", actor, 80, 3600000);
    if (!limit.allowed) throw new AdminError(429, "Зураг байршуулах хязгаарт хүрлээ. Түр хүлээнэ үү.");
    const bytes = await readAdminBody(request, MAX_IMAGE_UPLOAD_BYTES);
    const image = await convertAdminImage(bytes).catch(() => {
      throw new AdminError(415, "4 МБ хүртэлх JPEG, PNG эсвэл WebP зураг сонгоно уу.");
    });
    if (image.byteLength > MAX_IMAGE_UPLOAD_BYTES) throw new AdminError(413, "Жижиг хэмжээтэй зураг сонгоно уу.");
    const saved = await db.adminImage.create({ data: { actor, bytes: new Uint8Array(image) }, select: { id: true } });
    return Response.json({ ok: true, url: ADMIN_IMAGE_PATH + saved.id }, { status: 201 });
  } catch (failure) {
    return adminFailure(failure);
  }
}
