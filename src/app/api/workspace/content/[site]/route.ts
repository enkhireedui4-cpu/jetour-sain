import { z } from "zod";
import { db } from "@/lib/db";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson } from "@/lib/admin-http";
import { requireWorkspaceOrigin, requireWorkspaceSession } from "@/lib/workspace-session";
import { readWorkspaceCatalog } from "@/lib/workspace-catalog";
import {
  discardWorkspaceDraft, publishWorkspaceDraft, requestWorkspaceBuild, resetWorkspaceEntry, restoreWorkspaceRelease, saveWorkspaceDraft,
  workspaceEntrySchema, workspaceKeySchema, workspaceSiteSchema,
} from "@/lib/workspace-content";
import { workspaceHeroKey } from "@/lib/workspace-hero";

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), key: workspaceKeySchema, entry: workspaceEntrySchema, revision: z.uuid().nullable() }),
  z.object({ action: z.literal("publish"), key: workspaceKeySchema, revision: z.uuid() }),
  z.object({ action: z.literal("discard"), key: workspaceKeySchema, revision: z.uuid() }),
  z.object({ action: z.literal("reset"), key: workspaceKeySchema, revision: z.uuid() }),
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
    const admin = await requireWorkspaceSession();
    const parsed = action.safeParse(await readAdminJson(request));
    if (!parsed.success) throw new AdminError(400, "Агуулгын талбарын утга, холбоос эсвэл хувилбарыг шалгана уу.");
    const input = parsed.data;
    if (input.action === "save") {
      if (site.data === "sain") {
        const catalog = await readWorkspaceCatalog(site.data);
        if (catalog[input.key]?.kind !== input.entry.kind) throw new AdminError(400, "Сайтын бүртгэлд ийм ID, төрөл байхгүй байна.");
      }
      const draft = await saveWorkspaceDraft(db, site.data, input.key, input.entry, input.revision, admin.username);
      return Response.json({ revision: draft.revision, message: "Ноорог хадгаллаа." });
    }
    if (input.action === "discard") {
      await discardWorkspaceDraft(db, site.data, input.key, input.revision, admin.username);
      return Response.json({ message: "Ноорог цуцаллаа." });
    }
    if (input.action === "publish") {
      if (site.data === "sain" && !(await readWorkspaceCatalog(site.data))[input.key]) {
        throw new AdminError(400, "Сайтын бүртгэлд ийм ID байхгүй байна.");
      }
      await publishWorkspaceDraft(db, site.data, input.key, input.revision, admin.username);
    }
    if (input.action === "reset") await resetWorkspaceEntry(db, site.data, input.key, input.revision, admin.username);
    if ((input.action === "publish" || input.action === "reset") && site.data === "chery" && workspaceHeroKey(input.key)) {
      return Response.json({ message: "Слайд шинэчлэгдлээ. Chery-ийн нүүр хуудсанд 30 секунд орчимд гарна." });
    }
    if (input.action === "restore") await restoreWorkspaceRelease(db, site.data, input.releaseId, input.expectedVersion, admin.username);
    const build = await requestWorkspaceBuild(site.data);
    return Response.json({ build, message: buildMessages[build] });
  } catch (error) { return adminFailure(error); }
}
