import { requireAdminPage } from "@/lib/admin-guard";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadEditor } from "@/lib/admin-editor";
import { offerPayload } from "@/lib/admin-content-fields";
import OfferForm from "../offer-form";

export default async function EditOfferPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const { live, draft, state } = await loadEditor(db, "offers", id);
  if (!live && !draft) notFound();
  const offer = { ...offerPayload.parse(draft ? JSON.parse(draft.payloadJson) : live), id };

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#17181B] mb-6">Санал засах</h1>
      <OfferForm initial={offer} draft={state} key={state.version ?? state.baseUpdatedAt ?? id} />
    </div>
  );
}
