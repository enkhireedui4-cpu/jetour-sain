import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const datasourceUrl = process.env.DIRECT_URL || process.env.DATABASE_URL || "";
if (!/^postgres(?:ql)?:\/\//.test(datasourceUrl)) {
  throw new Error("The three-site workspace migration requires PostgreSQL.");
}

let db;
try {
  const migration = readFileSync(new URL("../prisma/sql/three-site-workspace.sql", import.meta.url), "utf8");
  const statements = migration.split(";").map(statement => statement.trim()).filter(Boolean);
  db = new PrismaClient({ datasourceUrl, log: [] });
  // The statements come from the checked-in migration file.
  await db.$transaction(statements.map(statement => db.$executeRawUnsafe(statement)), { timeout: 30_000 });
  console.info("Three-site workspace tables are ready.");
} catch (error) {
  const code = typeof error?.code === "string" && /^[A-Z][A-Z0-9_]{1,30}$/.test(error.code) ? error.code : "UNAVAILABLE";
  console.error("Three-site workspace migration failed:", code);
  process.exitCode = 1;
} finally {
  await db?.$disconnect();
}
