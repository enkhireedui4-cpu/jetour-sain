import { storeAdminImage } from "@/lib/store-admin-image";
import { workspaceSite } from "@/lib/workspace-access";
import { requireWorkspaceOrigin, requireWorkspaceSession } from "@/lib/workspace-session";
import { adminFailure } from "@/lib/admin-http";
import { AdminError } from "@/lib/admin-error";

export async function POST(request: Request, { params }: { params: Promise<{ site: string }> }) {
  try {
    requireWorkspaceOrigin(request);
    const site = workspaceSite.safeParse((await params).site);
    if (!site.success) throw new AdminError(404, "Сайт олдсонгүй.");
    const actor = await requireWorkspaceSession(site.data, "edit");
    const url = await storeAdminImage(request, actor.email, site.data);
    return Response.json({ url }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return adminFailure(error); }
}
