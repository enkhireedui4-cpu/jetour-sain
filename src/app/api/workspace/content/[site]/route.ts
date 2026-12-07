import { z } from "zod";
import { db } from "@/lib/db";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson } from "@/lib/admin-http";
import { requireWorkspaceOrigin, requireWorkspaceSession } from "@/lib/workspace-session";
import { readSainCatalog } from "@/lib/workspace-catalog";
import {
  publishWorkspaceDraft, requestWorkspaceBuild, restoreWorkspaceRelease, saveWorkspaceDraft,
  workspaceEntrySchema, workspaceKeySchema, workspaceSiteSchema,
} from "@/lib/workspace-content";

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), key: workspaceKeySchema, entry: workspaceEntrySchema, revision: z.uuid().nullable() }),
  z.object({ action: z.literal("publish"), key: workspaceKeySchema, revision: z.uuid() }),
  z.object({ action: z.literal("restore"), releaseId: z.union([z.uuid(), z.literal("initial")]), expectedVersion: z.uuid() }),
  z.object({ action: z.literal("build") }),
]);
const buildMessages = {
  pending: "Агуулга хадгалагдаж, сайт шинэчлэгдэхээр дараалалд орлоо.",
  missing: "Нийтэлсэн хувилбар хадгалагдлаа. Сайтын build холболт шаардлагатай.",
  failure: "Хувилбар хадгалагдлаа. Сайтын build эхэлсэнгүй. Дахин оролдоно уу.",
};

export async function POST(request: Request, { params }: { params: Promise<{ site: string }> }) {
  try {
    requireWorkspaceOrigin(request);
    const site = workspaceSiteSchema.safeParse((await params).site);
    if (!site.success) throw new AdminError(404, "Сайт олдсонгүй.");
    await requireWorkspaceSession(site.data, "edit");
    const parsed = action.safeParse(await readAdminJson(request));
    if (!parsed.success) throw new AdminError(400, "Агуулгын талбарын утга, холбоос эсвэл хувилбарыг шалгана уу.");
    const input = parsed.data;
    if (input.action === "save") {
      const staff = await requireWorkspaceSession(site.data, "edit");
      if (site.data === "sain") {
        const catalog = await readSainCatalog();
        if (catalog[input.key]?.kind !== input.entry.kind) throw new AdminError(400, "Сайтын бүртгэлд ийм ID, төрөл байхгүй байна.");
      }
      const draft = await saveWorkspaceDraft(db, site.data, input.key, input.entry, input.revision, staff.email);
      return Response.json({ revision: draft.revision, message: "Ноорог хадгаллаа." });
    }
    const staff = await requireWorkspaceSession(site.data, "publish");
    if (input.action === "publish") {
      if (site.data === "sain" && !(await readSainCatalog())[input.key]) {
        throw new AdminError(400, "Сайтын бүртгэлд ийм ID байхгүй байна.");
      }
      await publishWorkspaceDraft(db, site.data, input.key, input.revision, staff.email);
    }
    if (input.action === "restore") await restoreWorkspaceRelease(db, site.data, input.releaseId, input.expectedVersion, staff.email);
    const build = await requestWorkspaceBuild(site.data);
    return Response.json({ build, message: buildMessages[build] });
  } catch (error) { return adminFailure(error); }
}
