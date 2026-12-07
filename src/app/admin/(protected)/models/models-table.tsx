import type { CarModel } from "@prisma/client";
import { ContentTable } from "../_ui/content-table";

export default function ModelsTable({ models }: { models: Pick<CarModel, "id" | "order" | "name" | "price" | "startingPrice" | "status" | "published">[] }) {
  return <ContentTable kind="models" columns={["Дараалал", "Загвар", "Үнэ", "Борлуулалт", "Харагдах байдал"]}
    rows={models.map((model) => ({ id: model.id, cells: [
      model.order, model.name, model.startingPrice || model.price || "—",
      model.status === "available" ? "Зарагдаж байна" : "Тун удахгүй",
      model.published ? "Нийтэлсэн" : "Нуусан",
    ] }))} empty="Бүртгэсэн загвар байхгүй." />;
}
