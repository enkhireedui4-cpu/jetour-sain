import { PrismaClient } from "@prisma/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUT = "db/content.json";

function sortKeys(obj) {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
}

function strip(row) {
  const { createdAt: _c, updatedAt: _u, ...rest } = row;
  return sortKeys(rest);
}

const db = new PrismaClient();

try {
  const [carModels, newsArticles, promotions] = await Promise.all([
    db.carModel.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] }),
    db.newsArticle.findMany({ orderBy: [{ dateIso: "desc" }, { id: "asc" }] }),
    db.promotion.findMany({ orderBy: [{ id: "asc" }] }),
  ]);

  const payload = {
    version: 1,
    carModels: carModels.map(strip),
    newsArticles: newsArticles.map(strip),
    promotions: promotions.map(strip),
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(payload, null, 2) + "\n", "utf8");

  console.log(`${OUT} бичигдэв`);
  console.log(`  carModels    ${payload.carModels.length}`);
  console.log(`  newsArticles ${payload.newsArticles.length}`);
  console.log(`  promotions   ${payload.promotions.length}`);
  console.log("  (Lead ба AdminUser зориуд гараагүй — хувийн өгөгдөл/нэвтрэх мэдээлэл)");
} finally {
  await db.$disconnect();
}
