import { PrismaClient } from "@prisma/client";

if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== "codex/lead-maintenance-1207") {
  throw new Error("Run lead maintenance on its dedicated preview branch.");
}
const target = JSON.parse(process.env.LEAD_MAINTENANCE_TARGET ?? "null");
if (!target?.name || !target?.phone || !target?.minute) throw new Error("Lead target is missing.");
const norm = (s) => String(s ?? "").normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
const digits = (s) => String(s ?? "").replace(/\D/g, "").replace(/^976(?=\d{8}$)/, "");
const testName = /^(?:test|testing|тест)(?:[\s._-]*(?:test|testing|lead|user|request|тест|хүсэлт|\d+))*$/iu;
const testNote = /^(?:test|testing|тест)(?:\s+(?:lead|request|хүсэлт))?$/iu;
const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL, log: [] });
const job = "2026-12-07-authorized-test-lead-cleanup";
const resource = "jetour.lead-maintenance";
const knownOrigin = "https://jetour.mn";
const authHost = URL.canParse(process.env.NEXTAUTH_URL ?? "") ? new URL(process.env.NEXTAUTH_URL).origin : null;
console.info("Archive origin diagnosis " + JSON.stringify({
  canonicalMatchesAuth: authHost === knownOrigin,
  legacyAuthAlias: authHost === "https://jetour.sainmotors.mn",
  previewHostIsCanonical: process.env.VERCEL_URL === "jetour.mn",
}));

try {
  const report = await db.$transaction(async (tx) => {
    if (await tx.adminAudit.findFirst({ where: { resource, recordId: job } })) return { alreadyComplete: true };
    const rows = await tx.lead.findMany({
      where: { OR: [
        { phone: { contains: target.phone } },
        ...["test", "тест"].flatMap((needle) => [
          { name: { contains: needle, mode: "insensitive" } },
          { message: { contains: needle, mode: "insensitive" } },
          { adminNote: { contains: needle, mode: "insensitive" } },
          { payloadJson: { contains: needle, mode: "insensitive" } },
        ]),
      ] },
      select: { id: true, name: true, phone: true, status: true, createdAt: true, archivedAt: true, message: true, adminNote: true, payloadJson: true },
    });
    const byIdentity = rows.filter((row) => norm(row.name) === norm(target.name) && digits(row.phone) === digits(target.phone));
    const targetLead = byIdentity.filter((row) => row.createdAt.toISOString().startsWith(target.minute));
    if (targetLead.length !== 1) {
      console.info("Lead match verification " + JSON.stringify({ byIdentity: byIdentity.length, byMinute: targetLead.length }));
      throw new Error("The specified lead did not match exactly once.");
    }
    const tests = rows.filter((row) => {
      let originalMessage;
      try { originalMessage = JSON.parse(row.payloadJson)?.message; } catch { /* legacy lead */ }
      return testName.test(norm(row.name)) || [row.message, row.adminNote, originalMessage].some((note) => testNote.test(norm(note)));
    });
    const ids = [...new Set([...targetLead, ...tests].map(({ id }) => id))];
    // Verify that the column can be written on the production database in the same transaction.
    const verified = await tx.lead.update({ where: { id: targetLead[0].id }, data: { archivedAt: new Date() }, select: { archivedAt: true } });
    if (!verified.archivedAt) throw new Error("Archive column verification failed.");
    await tx.leadReceipt.deleteMany({ where: { leadId: { in: ids } } });
    const removed = await tx.lead.deleteMany({ where: { id: { in: ids } } });
    if (removed.count !== ids.length || await tx.lead.count({ where: { id: { in: ids } } })) throw new Error("Lead deletion count mismatch.");
    await tx.adminAudit.createMany({ data: [
      ...ids.map((id) => ({ resource: "jetour.lead", recordId: id, action: "purge", actor: "authorized-maintenance" })),
      { resource, recordId: job, action: "complete", actor: "authorized-maintenance" },
    ] });
    return { screenshot: 1, tests: tests.filter((row) => row.id !== targetLead[0].id).length, removed: removed.count, databaseArchiveVerified: true };
  }, { isolationLevel: "Serializable", timeout: 20000 });
  console.info("Lead maintenance result " + JSON.stringify(report));
} catch (error) {
  const code = typeof error?.code === "string" && /^P\d{4}$/.test(error.code) ? error.code : "ABORTED";
  console.error("Lead maintenance failed " + code);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
