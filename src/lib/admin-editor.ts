import type { AdminDraft, Prisma } from "@prisma/client";
import { getLiveContent } from "./admin-content";
import type { ContentKind } from "./admin-content-fields";

export type DraftState = { baseUpdatedAt: string | null; version: string | null };

export function editorState(live: { updatedAt: Date } | null, draft: AdminDraft | null): DraftState {
  return {
    baseUpdatedAt: draft ? draft.baseUpdatedAt?.toISOString() ?? null : live?.updatedAt.toISOString() ?? null,
    version: draft?.version ?? null,
  };
}

export async function loadEditor(db: Prisma.TransactionClient, kind: ContentKind, recordId: string) {
  const [live, draft] = await Promise.all([
    getLiveContent(db, kind, recordId),
    db.adminDraft.findUnique({ where: { kind_recordId: { kind, recordId } } }),
  ]);
  return { live, draft, state: editorState(live, draft) };
}
