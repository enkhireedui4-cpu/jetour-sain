import { workspaceSite } from "@/lib/workspace-access";
import { requireWorkspaceOrigin, requireWorkspaceSession } from "@/lib/workspace-session";
import { updateWorkspaceLead, workspaceLeadChange } from "@/lib/workspace-leads";
import { adminFailure, readAdminJson } from "@/lib/admin-http";
import { AdminError } from "@/lib/admin-error";

export async function PATCH(request: Request, { params }: { params: Promise<{ site: string; id: string }> }) {
  try {
    requireWorkspaceOrigin(request);
    const { site, id } = await params;
    const kind = workspaceSite.safeParse(site);
    if (!kind.success || id.length > 100) throw new AdminError(404, "Хүсэлт олдсонгүй.");
    const staff = await requireWorkspaceSession(kind.data, "leads");
    const change = workspaceLeadChange.safeParse(await readAdminJson(request));
    if (!change.success) throw new AdminError(400, "Хүсэлтийн өөрчлөлтийг шалгана уу.");
    const lead = await updateWorkspaceLead(kind.data, id, change.data, staff.email);
    return Response.json({ lead }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return adminFailure(error);
  }
}
