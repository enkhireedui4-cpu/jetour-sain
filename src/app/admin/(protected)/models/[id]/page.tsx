import { requireAdminPage } from "@/lib/admin-guard";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadEditor } from "@/lib/admin-editor";
import { modelPayload } from "@/lib/admin-content-fields";
import ModelForm from "../model-form";

export default async function EditModelPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const { live, draft, state } = await loadEditor(db, "models", id);
  if (!live && !draft) notFound();
  const model = { ...modelPayload.parse(draft ? JSON.parse(draft.payloadJson) : live), id };

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#17181B] mb-6">Загвар засах — {model.name}</h1>
      <ModelForm initial={model} draft={state} key={state.version ?? state.baseUpdatedAt ?? id} />
    </div>
  );
}
