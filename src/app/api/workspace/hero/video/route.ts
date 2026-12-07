import { db } from "@/lib/db";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminBody } from "@/lib/admin-http";
import { consumeRateLimit } from "@/lib/rate-limit";
import { cheryHeroVideoSite, maxHeroVideoBytes, workspaceHeroVideoPath } from "@/lib/workspace-hero";
import { isWorkspaceMp4 } from "@/lib/workspace-mp4";
import { requireWorkspaceOrigin, requireWorkspaceSession } from "@/lib/workspace-session";

export async function POST(request: Request) {
  try {
    requireWorkspaceOrigin(request);
    const admin = await requireWorkspaceSession();
    const limit = await consumeRateLimit("workspace-hero-upload", admin.username, 12, 3600000);
    if (!limit.allowed) throw new AdminError(429, "Бичлэг байршуулах хязгаарт хүрлээ. Түр хүлээнэ үү.");
    const bytes = await readAdminBody(request, maxHeroVideoBytes);
    if (!isWorkspaceMp4(bytes)) throw new AdminError(415, "4 МБ хүртэлх MP4 бичлэг сонгоно уу.");
    const saved = await db.adminImage.create({
      data: { actor: admin.username, site: cheryHeroVideoSite, bytes: new Uint8Array(bytes) }, select: { id: true },
    });
    return Response.json({ url: workspaceHeroVideoPath(saved.id) }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return adminFailure(error);
  }
}
