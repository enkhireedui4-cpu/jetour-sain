import type { Promotion } from "@prisma/client";
import { ContentTable } from "../_ui/content-table";

export default function OffersTable({ offers }: { offers: Pick<Promotion, "id" | "title" | "modelName" | "date" | "published">[] }) {
  return <ContentTable kind="offers" columns={["Гарчиг", "Загвар", "Огноо", "Харагдах байдал"]}
    rows={offers.map((offer) => ({ id: offer.id, cells: [
      offer.title, offer.modelName, offer.date, offer.published ? "Нийтэлсэн" : "Нуусан",
    ] }))} empty="Бүртгэсэн санал байхгүй." />;
}
