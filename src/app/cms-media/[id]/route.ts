import { ADMIN_IMAGE_ID } from "@/lib/admin-image";
import { requireAdminSession } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { getWorkspaceSession, onWorkspaceHost } from "@/lib/workspace-session";
import { hasWorkspaceAccess, workspaceSite } from "@/lib/workspace-access";

const notFound = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!ADMIN_IMAGE_ID.test(id)) return notFound();
  const visibility = await db.adminImage.findUnique({ where: { id }, select: { publishedAt: true, site: true } });
  if (!visibility) return notFound();
  if (!visibility.publishedAt) {
    if (await onWorkspaceHost()) {
      const staff = await getWorkspaceSession();
      const site = workspaceSite.safeParse(visibility.site);
      if (!staff || !site.success || !hasWorkspaceAccess(staff.grants, site.data, "edit")) return notFound();
    } else if (visibility.site !== "jetour" || (await requireAdminSession()).error) {
      return notFound();
    }
  }

  const image = await db.adminImage.findUnique({ where: { id }, select: { bytes: true } });
  if (!image) return notFound();
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": visibility.publishedAt ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
