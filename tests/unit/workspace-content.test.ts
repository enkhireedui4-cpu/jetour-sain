import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { GET } from "@/app/api/workspace/published/[site]/route";
import { GET as getHero } from "@/app/api/workspace/hero/route";
import {
  discardWorkspaceDraft, publishWorkspaceDraft, readWorkspaceSnapshot, requestWorkspaceBuild, resetWorkspaceEntry, restoreWorkspaceRelease,
  saveWorkspaceDraft, workspaceEntrySchema,
} from "@/lib/workspace-content";

const folder = mkdtempSync(join(tmpdir(), "jetour-published-test-"));
const url = "file:" + join(folder, "test.db").replaceAll("\\", "/");
const db = new PrismaClient({ datasourceUrl: url });
const actor = "test-publisher";
const model = {
  kind: "model", title: { mn: "Тест загвар", en: "Test model" }, priceMnt: 72000000,
  image: "/media/example.webp", brochure: "/brochures/example.pdf",
} as const;

vi.mock("@/lib/db", () => ({ get db() { return db; } }));

beforeAll(() => {
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}, 30_000);

beforeEach(async () => {
  await db.$transaction([
    db.workspaceSite.deleteMany(), db.workspaceRelease.deleteMany(), db.workspaceContent.deleteMany(),
    db.adminImage.deleteMany(), db.adminAudit.deleteMany(),
  ]);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

afterAll(async () => {
  await db.$disconnect();
  rmSync(folder, { recursive: true, force: true });
});

test("validates media and restricts snapshots to the supported fields", () => {
  expect(workspaceEntrySchema.parse(model)).toEqual(model);
  for (const image of ["//outside.example/picture.webp", "/media/../picture.webp", "/media/%2f/picture.webp", "https://outside.example/picture.webp"]) {
    expect(workspaceEntrySchema.safeParse({ ...model, image }).success).toBe(false);
  }
  for (const entry of [
    { ...model, priceMnt: -1 }, { ...model, priceMnt: 1.5 }, { ...model, brochure: "/docs/index.html" },
    { ...model, image: `/${"з".repeat(350)}.webp` },
    { ...model, title: { fr: "Text" } }, { ...model, unpublishedNote: "Private" },
    { kind: "showroom", priceMnt: 100 },
  ]) {
    expect(workspaceEntrySchema.safeParse(entry).success).toBe(false);
  }
});

test("copies bundled or approved video choices without losing an explicit removal", () => {
  for (const video of ["/assets/video/showroom.mp4", "https://demo.public.blob.vercel-storage.com/campaign.webm", null]) {
    expect(workspaceEntrySchema.parse({ kind: "model", video, gallery: [] })).toEqual({ kind: "model", video, gallery: [] });
  }
  for (const video of ["/assets/video/../film.mp4", "https://unknown.example/film.mp4", "https://demo.public.blob.vercel-storage.com.bad.example/film.mp4"]) {
    expect(workspaceEntrySchema.safeParse({ kind: "model", video }).success).toBe(false);
  }
});

test("home hero publication makes a clip public without altering the build snapshot", async () => {
  const upload = await db.adminImage.create({ data: { bytes: Uint8Array.of(1), site: "chery-hero-video", actor } });
  const entry = {
    kind: "hero" as const, title: { en: "A different opening frame" }, image: "/assets/img/hero-t8-saltlake-v1.webp",
    video: "/cms-video/" + upload.id + ".mp4", heroModel: "tiggo-8" as const, position: 2,
  };
  const draft = await saveWorkspaceDraft(db, "chery", "hero-tiggo-8", entry, null, actor);
  expect((await (await getHero()).json()).entries).toEqual({});
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: upload.id } })).publishedAt).toBeNull();
  await publishWorkspaceDraft(db, "chery", "hero-tiggo-8", draft.revision, actor);
  const live = await (await getHero()).json();
  expect(live.entries["hero-tiggo-8"]).toEqual({ ...entry, video: "https://jetour.mn" + entry.video });
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: upload.id } })).publishedAt).not.toBeNull();
  const generic = await GET(new Request("http://localhost"), { params: Promise.resolve({ site: "chery" }) });
  expect((await generic.json()).entries).toEqual({});
});

test("requires a picture and title for new slides and protects the last visible slide", async () => {
  await expect(saveWorkspaceDraft(db, "chery", "hero-068800cd-1283-4089-9c14-3c31afe1e716", { kind: "hero" }, null, actor))
    .rejects.toMatchObject({ status: 400 });
  await expect(saveWorkspaceDraft(db, "sain", "hero-tiggo-2", { kind: "hero", hidden: true }, null, actor))
    .rejects.toMatchObject({ status: 400 });
  const keys = ["hero-tiggo-8", "hero-tiggo-7", "hero-tiggo-4", "hero-tiggo-2"];
  for (const key of keys.slice(0, 3)) {
    const draft = await saveWorkspaceDraft(db, "chery", key, { kind: "hero", hidden: true }, null, actor);
    await publishWorkspaceDraft(db, "chery", key, draft.revision, actor);
  }
  const last = await saveWorkspaceDraft(db, "chery", keys[3], { kind: "hero", hidden: true }, null, actor);
  await expect(publishWorkspaceDraft(db, "chery", keys[3], last.revision, actor)).rejects.toMatchObject({ status: 400 });
});

test("discarding a draft preserves the published version", async () => {
  const draft = await saveWorkspaceDraft(db, "chery", "example", model, null, actor);
  const published = await publishWorkspaceDraft(db, "chery", "example", draft.revision, actor);
  const current = await db.workspaceContent.findUniqueOrThrow({ where: { site_key: { site: "chery", key: "example" } } });
  const changed = await saveWorkspaceDraft(db, "chery", "example", { ...model, gallery: [], video: null }, current.revision, actor);
  await discardWorkspaceDraft(db, "chery", "example", changed.revision, actor);
  expect(await readWorkspaceSnapshot(db, "chery")).toEqual(published);
  await expect(publishWorkspaceDraft(db, "chery", "example", changed.revision, actor)).rejects.toMatchObject({ status: 409 });
});

test("resetting one entry preserves the other entries and can be restored", async () => {
  const first = await saveWorkspaceDraft(db, "chery", "first", model, null, actor);
  const second = await saveWorkspaceDraft(db, "chery", "second", model, null, actor);
  await publishWorkspaceDraft(db, "chery", "first", first.revision, actor);
  const published = await publishWorkspaceDraft(db, "chery", "second", second.revision, actor);
  const row = await db.workspaceContent.findUniqueOrThrow({ where: { site_key: { site: "chery", key: "first" } } });
  const reset = await resetWorkspaceEntry(db, "chery", "first", row.revision, actor);
  expect(reset.entries).toEqual({ second: model });
  const restored = await restoreWorkspaceRelease(db, "chery", published.version, reset.version, actor);
  expect(restored.entries).toEqual(published.entries);
});

test("serves an empty version before publication and keeps drafts private", async () => {
  await saveWorkspaceDraft(db, "chery", "example", model, null, actor);
  const request = new Request("http://localhost/api/workspace/published/chery");
  const response = await GET(request, { params: Promise.resolve({ site: "chery" }) });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ version: "initial", entries: {} });
  expect((await GET(request, { params: Promise.resolve({ site: "jetour" }) })).status).toBe(404);
});

test("publishes only the requested site and retains other live entries and translations", async () => {
  const cheryDraft = await saveWorkspaceDraft(db, "chery", "example", model, null, actor);
  const sainDraft = await saveWorkspaceDraft(db, "sain", "example", { ...model, priceMnt: 50000000 }, null, actor);
  await publishWorkspaceDraft(db, "chery", "example", cheryDraft.revision, actor);
  const showroom = await saveWorkspaceDraft(db, "chery", "showroom", { kind: "showroom", image: "/media/showroom.webp" }, null, actor);
  const snapshot = await publishWorkspaceDraft(db, "chery", "showroom", showroom.revision, actor);
  expect(await readWorkspaceSnapshot(db, "chery")).toEqual({
    version: snapshot.version,
    entries: { example: { ...model, title: { mn: "Тест загвар", en: "Test model" } }, showroom: { kind: "showroom", image: "/media/showroom.webp" } },
  });
  expect(await readWorkspaceSnapshot(db, "sain")).toEqual({ version: "initial", entries: {} });
  expect((await publishWorkspaceDraft(db, "sain", "example", sainDraft.revision, actor)).entries.example.priceMnt).toBe(50000000);
});

test("publishes managed assets with the snapshot and rolls back a missing asset", async () => {
  const image = await db.adminImage.create({ data: { bytes: Buffer.from([1]), actor, site: "sain" } });
  const missingImage = "5a206e3a-89ca-4268-946f-d83fb589b2d1";
  const draft = await saveWorkspaceDraft(db, "sain", "example", {
    kind: "model", image: `/cms-media/${image.id}`, gallery: [`https://jetour.mn/cms-media/${missingImage}`],
  }, null, actor);
  await expect(publishWorkspaceDraft(db, "sain", "example", draft.revision, actor)).rejects.toMatchObject({ status: 400 });
  expect(await readWorkspaceSnapshot(db, "sain")).toEqual({ version: "initial", entries: {} });
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: image.id } })).publishedAt).toBeNull();
  expect(await db.workspaceRelease.count()).toBe(0);

  const corrected = await saveWorkspaceDraft(db, "sain", "example", { kind: "model", image: `/cms-media/${image.id}` }, draft.revision, actor);
  const visible = await publishWorkspaceDraft(db, "sain", "example", corrected.revision, actor);
  expect(visible.entries.example.image).toBe(`https://jetour.mn/cms-media/${image.id}`);
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: image.id } })).publishedAt).toBeInstanceOf(Date);
});

test("an unpublished upload cannot be exposed by another site's publication", async () => {
  const image = await db.adminImage.create({ data: { bytes: Buffer.from([1]), actor, site: "chery" } });
  const draft = await saveWorkspaceDraft(db, "sain", "example", { kind: "model", image: "/cms-media/" + image.id }, null, actor);
  await expect(publishWorkspaceDraft(db, "sain", "example", draft.revision, actor)).rejects.toMatchObject({ status: 400 });
  expect((await db.adminImage.findUniqueOrThrow({ where: { id: image.id } })).publishedAt).toBeNull();
});

test("rejects competing changes from stale revisions and creates one release", async () => {
  const draft = await saveWorkspaceDraft(db, "chery", "example", model, null, actor);
  const latest = await saveWorkspaceDraft(db, "chery", "example", { ...model, priceMnt: 56000000 }, draft.revision, actor);
  await expect(saveWorkspaceDraft(db, "chery", "example", model, draft.revision, actor)).rejects.toMatchObject({ status: 409 });
  await expect(publishWorkspaceDraft(db, "chery", "example", draft.revision, actor)).rejects.toMatchObject({ status: 409 });

  const competing = await Promise.allSettled([
    publishWorkspaceDraft(db, "chery", "example", latest.revision, actor),
    publishWorkspaceDraft(db, "chery", "example", latest.revision, "another-publisher"),
  ]);
  expect(competing.filter(result => result.status === "fulfilled")).toHaveLength(1);
  expect(competing.find(result => result.status === "rejected")).toMatchObject({ reason: { status: 409 } });
  expect((await readWorkspaceSnapshot(db, "chery")).entries.example.priceMnt).toBe(56000000);
  expect(await db.workspaceRelease.count()).toBe(1);
});

test("restores an immutable site release and preserves unpublished drafts", async () => {
  const original = await saveWorkspaceDraft(db, "chery", "example", model, null, actor);
  const first = await publishWorkspaceDraft(db, "chery", "example", original.revision, actor);
  const extra = await saveWorkspaceDraft(db, "chery", "item", { kind: "offer", title: { en: "Offer" } }, null, actor);
  const second = await publishWorkspaceDraft(db, "chery", "item", extra.revision, actor);
  const row = await db.workspaceContent.findUniqueOrThrow({ where: { site_key: { site: "chery", key: "item" } } });
  const pending = await saveWorkspaceDraft(db, "chery", "item", { kind: "offer", title: { en: "Unpublished offer" } }, row.revision, actor);

  await expect(restoreWorkspaceRelease(db, "sain", first.version, "initial", actor)).rejects.toMatchObject({ status: 404 });
  await expect(restoreWorkspaceRelease(db, "chery", first.version, first.version, actor)).rejects.toMatchObject({ status: 409 });
  const restored = await restoreWorkspaceRelease(db, "chery", first.version, second.version, actor);
  expect(restored.version).not.toBe(first.version);
  expect(await readWorkspaceSnapshot(db, "chery")).toEqual({ version: restored.version, entries: { example: model } });
  expect(JSON.parse((await db.workspaceRelease.findUniqueOrThrow({ where: { id: second.version } })).snapshotJson)).toEqual(second);
  const updated = await db.workspaceContent.findUniqueOrThrow({ where: { site_key: { site: "chery", key: "item" } } });
  expect(updated.publishedJson).toBeNull();
  expect(updated.draftJson).toBe(pending.draftJson);
  expect(updated.revision).not.toBe(pending.revision);
  expect(await db.adminAudit.count({ where: { resource: "workspace:chery", actor, action: "restore" } })).toBe(1);
});

test("can restore bundled content after the first workspace publication", async () => {
  const draft = await saveWorkspaceDraft(db, "chery", "example", model, null, actor);
  const first = await publishWorkspaceDraft(db, "chery", "example", draft.revision, actor);
  const restored = await restoreWorkspaceRelease(db, "chery", "initial", first.version, actor);
  expect(restored.version).not.toBe("initial");
  expect(await readWorkspaceSnapshot(db, "chery")).toEqual({ version: restored.version, entries: {} });
});

test("reports build request outcomes without following redirects or exposing hook credentials", async () => {
  const sender = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null, { status: 201 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 })).mockRejectedValueOnce(new Error("Secret hook URL"));
  vi.stubGlobal("fetch", sender);
  vi.stubEnv("CHERY_WORKSPACE_DEPLOY_HOOK", "");
  vi.stubEnv("SAIN_WORKSPACE_DEPLOY_HOOK", "https://outside.example/v1/integrations/deploy/prj_test/token");
  expect(await requestWorkspaceBuild("chery")).toBe("missing");
  expect(await requestWorkspaceBuild("sain")).toBe("failure");
  expect(sender).not.toHaveBeenCalled();

  vi.stubEnv("CHERY_WORKSPACE_DEPLOY_HOOK", "https://api.vercel.com/v1/integrations/deploy/prj_test/token");
  expect(await requestWorkspaceBuild("chery")).toBe("pending");
  expect(sender).toHaveBeenCalledWith(expect.any(URL), expect.objectContaining({ method: "POST", redirect: "error" }));
  expect(await requestWorkspaceBuild("chery")).toBe("failure");
  expect(await requestWorkspaceBuild("chery")).toBe("failure");
});
