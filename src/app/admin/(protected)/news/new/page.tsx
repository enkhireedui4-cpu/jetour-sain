import { requireAdminPage } from "@/lib/admin-guard";
import NewsForm from "../news-form";

export default async function NewNewsPage() {
  await requireAdminPage();
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-[#17181B] mb-6">Шинэ мэдээ нэмэх</h1>
      <NewsForm />
    </div>
  );
}
