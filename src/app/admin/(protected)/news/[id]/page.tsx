import { requireAdminPage } from "@/lib/admin-guard";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadEditor } from "@/lib/admin-editor";
import { newsPayload } from "@/lib/admin-content-fields";
import NewsForm from "../news-form";

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const { live, draft, state } = await loadEditor(db, "news", id);
  if (!live && !draft) notFound();
  const article = { ...newsPayload.parse(draft ? JSON.parse(draft.payloadJson) : live), id };

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#17181B] mb-6">Мэдээ засах</h1>
      <NewsForm initial={article} draft={state} key={state.version ?? state.baseUpdatedAt ?? id} />
    </div>
  );
}
