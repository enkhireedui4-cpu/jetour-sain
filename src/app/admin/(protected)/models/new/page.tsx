import { requireAdminPage } from "@/lib/admin-guard";
import ModelForm from "../model-form";

export default async function NewModelPage() {
  await requireAdminPage();
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#17181B] mb-6">Шинэ загвар нэмэх</h1>
      <ModelForm />
    </div>
  );
}
