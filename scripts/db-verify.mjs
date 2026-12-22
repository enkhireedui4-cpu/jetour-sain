import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";

const SRC = process.argv[2] ?? "db/content.json";
const db = new PrismaClient();

const payload = JSON.parse(readFileSync(SRC, "utf8"));
const TABLES = [
  ["carModel", "carModels", "Загвар"],
  ["newsArticle", "newsArticles", "Мэдээ"],
  ["promotion", "promotions", "Санал"],
];

const url = process.env.DATABASE_URL ?? "";
const kind = url.startsWith("file:")
  ? "SQLite (локал)"
  : /neon\.tech/i.test(url)
    ? "Neon Postgres"
    : url.startsWith("postgres")
      ? "Postgres"
      : "тодорхойгүй";
console.log(`Шалгаж байна: ${kind}\n`);

const brief = (value) => {
  const text = JSON.stringify(value ?? null);
  return text.length > 60 ? `(${text.length} тэмдэгт)` : text;
};

let missingTotal = 0;
let staleTotal = 0;

for (const [model, key, label] of TABLES) {
  const expected = payload[key] ?? [];
  let rows;
  try {
    rows = await db[model].findMany();
  } catch (e) {
    const msg = String(e.message).replace(/\s+/g, " ").trim();
    console.log(`${label}: ⚠ уншиж чадсангүй`);
    if (/must start with the protocol `postgresql/.test(msg)) {
      console.log(`   Prisma client нь POSTGRES режимд, харин DATABASE_URL нь SQLite.`);
      console.log(`   → Локал ажиллах бол:  npm run db:generate`);
    } else if (/must start with the protocol `file:/.test(msg)) {
      console.log(`   Prisma client нь SQLITE режимд, харин DATABASE_URL нь Postgres.`);
      console.log(`   → Neon шалгах бол:  npm run db:generate:pg  (дараа нь дахин ажиллуул)`);
      console.log(`   → Дуусаад БУЦААЖ эдгээ:  npm run db:generate`);
    } else if (/does not exist|relation .* does not exist|P1001|P1017/.test(msg)) {
      console.log(`   Схем/холболт бэлэн биш.`);
      console.log(`   → npm run db:push:pg`);
    } else {
      console.log(`   ${msg.slice(0, 200)}`);
    }
    console.log("");
    missingTotal += expected.length;
    continue;
  }

  const byId = new Map(rows.map((r) => [r.id, r]));
  const missing = expected.filter((e) => !byId.has(e.id));
  const stale = expected.flatMap((e) => {
    const live = byId.get(e.id);
    const fields = live ? Object.keys(e).filter((field) => (e[field] ?? null) !== (live[field] ?? null)) : [];
    return fields.length ? [{ id: e.id, live, file: e, fields }] : [];
  });

  missingTotal += missing.length;
  staleTotal += stale.length;

  const mark = missing.length === 0 && stale.length === 0 ? "✓" : "⚠";
  console.log(
    `${mark} ${label.padEnd(8)} DB ${String(rows.length).padStart(3)} / файлд ${String(expected.length).padStart(3)}`
  );
  if (missing.length) console.log(`     ДУТУУ:      ${missing.map((m) => m.id).join(", ")}`);
  for (const { id, live, file, fields } of stale) {
    console.log(`     ЗӨРҮҮТЭЙ:   ${id}`);
    for (const field of fields) console.log(`        ${field}: DB ${brief(live[field])} | файл ${brief(file[field])}`);
  }
}

console.log("");
if (missingTotal === 0 && staleTotal === 0) {
  console.log("Агуулга бүрэн — импорт хийх шаардлагагүй.");
} else {
  console.log(`Дутуу ${missingTotal}, зөрүүтэй ${staleTotal} бичлэг.`);
  console.log("Анхаар: npm run db:import нь админаар зассан утгыг файлынхаар ДАРНА.");
  console.log("Зөрүү нь админы засвар биш гэдгийг дээрх талбараас шалгасны дараа л импортол.");
  console.log("Дараа нь Vercel дээр Redeploy — статик хуудсууд дахин бэлтгэгдэнэ.");
}

await db.$disconnect();
