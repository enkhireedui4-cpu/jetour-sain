import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const datasourceUrl = process.env.DIRECT_URL || process.env.DATABASE_URL || "";
if (!/^postgres(?:ql)?:\/\//.test(datasourceUrl)) {
  throw new Error("The admin workspace migration requires PostgreSQL.");
}

const migration = readFileSync(new URL("../prisma/sql/admin-workspace.sql", import.meta.url), "utf8");
const statements = migration.split(";").map((statement) => statement.trim()).filter(Boolean);
const db = new PrismaClient({ datasourceUrl, log: [] });
try {
  await db.$transaction(statements.map((statement) => db.$executeRawUnsafe(statement)), { timeout: 30000 });
  // Backfill only the new column. Legacy invalid JSON and records without a branch stay unchanged.
  let cursor;
  for (;;) {
    const rows = await db.lead.findMany({
      where: { branch: null, ...(cursor ? { id: { gt: cursor } } : {}) },
      orderBy: { id: "asc" }, take: 250, select: { id: true, payloadJson: true },
    });
    if (rows.length === 0) break;
    cursor = rows.at(-1).id;
    const updates = rows.flatMap(({ id, payloadJson }) => {
      try {
        const branch = JSON.parse(payloadJson)?.branch;
        return typeof branch === "string" && branch.trim()
          ? [db.lead.updateMany({ where: { id, branch: null }, data: { branch: branch.trim().slice(0, 200) } })] : [];
      } catch {
        return [];
      }
    });
    if (updates.length) await db.$transaction(updates, { timeout: 30000 });
  }
  console.info("Admin workspace tables are ready.");
} catch (error) {
  const code = typeof error?.code === "string" ? error.code : "UNAVAILABLE";
  console.error("Admin workspace migration failed:", code);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
