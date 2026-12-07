import { requireAdminPage } from "@/lib/admin-guard";
import OfferForm from "../offer-form";

export default async function NewOfferPage() {
  await requireAdminPage();
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#17181B] mb-6">Шинэ санал нэмэх</h1>
      <OfferForm />
    </div>
  );
}
