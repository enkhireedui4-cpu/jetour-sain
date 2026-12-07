import { db } from "@/lib/db";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson } from "@/lib/admin-http";
import { grantsFor, workspaceEmail } from "@/lib/workspace-access";
import { requireWorkspaceOrigin, requireWorkspaceSession } from "@/lib/workspace-session";
import { z } from "zod";

const staffUpdate = z.object({ email: workspaceEmail, enabled: z.boolean(), grants: z.record(z.string(), z.unknown()) });

export async function POST(request: Request) {
  try {
    requireWorkspaceOrigin(request);
    const actor = await requireWorkspaceSession();
    if (!actor.isOwner) throw new AdminError(403, "Ажилтны эрхийг эзэмшигч удирдана.");
    const parsed = staffUpdate.safeParse(await readAdminJson(request));
    if (!parsed.success || parsed.data.email === actor.email) throw new AdminError(400, "Ажилтны мэдээллээ шалгана уу.");
    const { email, enabled } = parsed.data;
    const grants = grantsFor(parsed.data.grants);
    if (enabled && Object.keys(grants).length === 0) throw new AdminError(400, "Дор хаяж нэг сайтын эрх сонгоно уу.");
    const grantsJson = JSON.stringify(grants);
    await db.$transaction([
      db.workspaceMember.upsert({ where: { email }, create: { email, grantsJson, enabled }, update: { grantsJson, enabled } }),
      db.adminAudit.create({ data: { actor: actor.email, action: enabled ? "grant" : "disable", resource: "workspace.staff", recordId: email } }),
    ]);
    return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return adminFailure(error); }
}
