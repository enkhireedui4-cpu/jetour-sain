import type { NewsArticle } from "@prisma/client";
import { ContentTable } from "../_ui/content-table";

export default function NewsTable({ news }: { news: Pick<NewsArticle, "id" | "title" | "date" | "type" | "published">[] }) {
  return <ContentTable kind="news" columns={["Гарчиг", "Огноо", "Төрөл", "Харагдах байдал"]}
    rows={news.map((article) => ({ id: article.id, cells: [
      article.title, article.date, article.type, article.published ? "Нийтэлсэн" : "Нуусан",
    ] }))} empty="Бүртгэсэн мэдээ байхгүй." />;
}
