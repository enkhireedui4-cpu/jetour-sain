import { z } from "zod";
import { requireAdminSession } from "@/lib/admin-guard";
import { contentKind, draftInput, recordId, revisionToken } from "@/lib/admin-content-fields";
import { discardDraft, editDraft, publishDraft, stageRevision } from "@/lib/admin-content";
import { invalidateContent } from "@/lib/content-cache";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson, rejectCrossOrigin } from "@/lib/admin-http";
import { db } from "@/lib/db";

const action = z.discriminatedUnion("action", [
  draftInput.extend({ action: z.literal("save") }),
  z.object({ action: z.literal("publish"), version: revisionToken }),
  z.object({ action: z.literal("discard"), version: revisionToken }),
  z.object({ action: z.literal("restore"), revisionId: recordId }),
]);

export async function POST(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { error, session } = await requireAdminSession();
  if (error) return error;
  try {
    rejectCrossOrigin(request);
    const route = await params;
    const kind = contentKind.safeParse(route.kind);
    const id = recordId.safeParse(route.id);
    if (!kind.success || !id.success) throw new AdminError(404, "Агуулга олдсонгүй.");
    const parsed = action.safeParse(await readAdminJson(request));
    if (!parsed.success) throw new AdminError(400, "Үйлдлийн мэдээллийг шалгана уу.");
    const input = parsed.data;
    if (input.action === "publish") {
      const permission = await requireAdminSession("publish");
      if (permission.error) return permission.error;
    }
    const actor = session.user?.name ?? "admin";

    switch (input.action) {
      case "save": {
        const draft = await editDraft(db, kind.data, id.data, input, actor);
        return Response.json({ ok: true, version: draft.version });
      }
      case "publish":
        await publishDraft(db, kind.data, id.data, input.version, actor);
        invalidateContent(kind.data);
        return Response.json({ ok: true });
      case "discard":
        await discardDraft(db, kind.data, id.data, input.version, actor);
        return Response.json({ ok: true });
      case "restore": {
        const draft = await stageRevision(db, kind.data, id.data, input.revisionId, actor);
        return Response.json({ ok: true, version: draft.version });
      }
    }
  } catch (failure) {
    return adminFailure(failure);
  }
}
