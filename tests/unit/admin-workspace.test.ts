import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, expect, test } from "vitest";

import { changeLead, listLeads } from "@/lib/admin-leads";
import { editDraft, publishDraft, stageRevision } from "@/lib/admin-content";

const folder = mkdtempSync(join(tmpdir(), "jetour-admin-test-"));
const url = "file:" + join(folder, "test.db").replaceAll("\\", "/");
const db = new PrismaClient({ datasourceUrl: url });
const actor = "test-operator";
const news = {
  slug: "test-release",
  title: "Published title",
  excerpt: "",
  content: "First version",
  image: "/news.webp",
  date: "2026.12.07",
  dateIso: "2026-12-07",
  tag: "",
  type: "Үйл явдал",
  accent: "electric",
  published: true,
};

beforeAll(() => {
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}, 30_000);

afterAll(async () => {
  await db.$disconnect();
  rmSync(folder, { recursive: true, force: true });
});

test("archives a request once and restores its original status", async () => {
  const lead = await db.lead.create({ data: { status: "contacted", modelId: "t2" } });
  await changeLead(db, lead.id, { action: "archive" }, actor);
  await changeLead(db, lead.id, { action: "archive" }, actor);
  expect((await listLeads(db, { view: "active", page: 1, model: "t2" })).rows).toEqual([]);
  expect((await listLeads(db, { view: "archive", page: 1, model: "t2" })).rows[0])
    .toMatchObject({ id: lead.id, status: "contacted" });
  await changeLead(db, lead.id, { action: "restore" }, actor);
  expect((await listLeads(db, { view: "active", page: 1, model: "t2" })).rows[0])
    .toMatchObject({ id: lead.id, status: "contacted" });
  expect(await db.adminAudit.count({ where: { recordId: lead.id } })).toBe(2);
});

test("keeps a draft private and can restore a previous publication", async () => {
  const image = await db.adminImage.create({ data: { bytes: Buffer.from([1]), actor } });
  const original = await db.newsArticle.create({ data: news });
  const draft = await editDraft(db, "news", original.id, {
    payload: { ...news, title: "Second title", image: "/cms-media/" + image.id },
    baseUpdatedAt: original.updatedAt.toISOString(),
    version: null,
  }, actor);
  expect((await db.newsArticle.findUniqueOrThrow({ where: { id: original.id } })).title).toBe("Published title");
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: image.id } })).publishedAt).toBeNull();
  await publishDraft(db, "news", original.id, draft.version, actor);
  expect((await db.newsArticle.findUniqueOrThrow({ where: { id: original.id } })).title).toBe("Second title");
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: image.id } })).publishedAt).toBeInstanceOf(Date);
  const previous = await db.adminRevision.findFirstOrThrow({ where: { recordId: original.id, action: "before" } });
  const rollback = await stageRevision(db, "news", original.id, previous.id, actor);
  await publishDraft(db, "news", original.id, rollback.version, actor);
  expect((await db.newsArticle.findUniqueOrThrow({ where: { id: original.id } })).title).toBe("Published title");
});

test("refuses to overwrite a newer saved draft", async () => {
  const key = "news-stale-test";
  const draft = await editDraft(db, "news", key, {
    payload: { ...news, slug: key },
    baseUpdatedAt: null,
    version: null,
  }, actor);
  await editDraft(db, "news", key, { payload: { ...news, slug: key }, baseUpdatedAt: null, version: draft.version }, actor);
  await expect(publishDraft(db, "news", key, draft.version, actor)).rejects.toMatchObject({ status: 409 });
  expect(await db.newsArticle.findUnique({ where: { id: key } })).toBeNull();
});

test("bounds the first page and omits duplicate intake data", async () => {
  const model = "page-size-fixture";
  await db.lead.createMany({
    data: Array.from({ length: 160 }, (_, index) => ({
      modelId: model, branch: "Төв салбар", message: "Synthetic inquiry ".repeat(20),
      payloadJson: JSON.stringify({ message: "Synthetic inquiry ".repeat(20), case: index }),
      createdAt: new Date(Date.UTC(2026, 11, 7, 0, index)),
    })),
  });
  const previous = await db.lead.findMany({ where: { modelId: model }, select: {
    id: true, name: true, phone: true, email: true, modelId: true, modelName: true, message: true,
    source: true, status: true, payloadJson: true, hubStatus: true, hubAttempts: true,
    hubNextAttemptAt: true, hubLockedUntil: true, createdAt: true,
  } });
  const { rows, total } = await listLeads(db, { view: "active", page: 1, model, branch: "Төв салбар" });
  expect(total).toBe(160);
  expect(rows).toHaveLength(40);
  expect(rows.every((row) => !("payloadJson" in row))).toBe(true);
  const before = Buffer.byteLength(JSON.stringify(previous));
  const after = Buffer.byteLength(JSON.stringify(rows));
  expect(after).toBeLessThan(before * 0.5);
  console.info(`Synthetic lead list: ${previous.length} → ${rows.length} rows, ${before} → ${after} JSON bytes`);
});

test("protects saved notes from a stale operator changing the assignee", async () => {
  const lead = await db.lead.create({ data: { assignedTo: "A", adminNote: "Original" } });
  const expected = { assignedTo: "A", adminNote: "Original" };
  await changeLead(db, lead.id, { action: "details", assignedTo: "A", adminNote: "B called", expected }, actor);
  await expect(changeLead(db, lead.id, { action: "details", assignedTo: "B", adminNote: "Original", expected }, actor))
    .rejects.toMatchObject({ status: 409 });
  expect((await db.lead.findUniqueOrThrow({ where: { id: lead.id } })).adminNote).toBe("B called");
});

test("a news draft without a publication date cannot break the public sitemap", async () => {
  const key = "missing-publication-date";
  const draft = await editDraft(db, "news", key, {
    payload: { ...news, slug: key, date: "", dateIso: "" }, baseUpdatedAt: null, version: null,
  }, actor);
  await expect(publishDraft(db, "news", key, draft.version, actor)).rejects.toMatchObject({ status: 400 });
  expect(await db.newsArticle.findUnique({ where: { id: key } })).toBeNull();
});
