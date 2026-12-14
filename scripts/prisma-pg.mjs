import { readFileSync, writeFileSync } from "node:fs";

const SRC = "prisma/schema.prisma";
const OUT = "prisma/schema.postgres.prisma";

const usePooling = Boolean(process.env.DIRECT_URL);

const PG_DATASOURCE = usePooling
  ? `datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}`
  : `datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}`;

const src = readFileSync(SRC, "utf8");
const out = src.replace(/datasource\s+db\s*\{[\s\S]*?\n\}/, PG_DATASOURCE);

if (!out.includes('"postgresql"')) {
  console.error("✗ datasource блок олдсонгүй. prisma/schema.prisma-г шалгана уу.");
  process.exit(1);
}

const banner =
  "// !!! ГАР АЖЛААР ЗАСАХГҮЙ — prisma/schema.prisma-аас автоматаар үүсгэсэн.\n" +
  "// Дахин үүсгэх: npm run db:generate:pg\n\n";

writeFileSync(OUT, banner + out, "utf8");
console.log(
  `✓ prisma/schema.postgres.prisma үүсгэлээ (PostgreSQL${usePooling ? " + directUrl pooling" : ""}).`
);
