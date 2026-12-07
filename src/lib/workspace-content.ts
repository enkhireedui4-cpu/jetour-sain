import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { AdminError } from "./admin-error";
import { ADMIN_IMAGE_ID, ADMIN_IMAGE_PATH } from "./admin-image";
import { safeErrorCode } from "./request-security";
import { bundledCheryHeroKeys, cheryHeroModels, cheryHeroVideoSite, maxCheryHeroSlides, workspaceHeroKey, workspaceHeroVideoId, workspaceHeroVideoPath } from "./workspace-hero";

const mediaOrigin = "https://jetour.mn";
const maxAssetPathLength = 2000;
const maxEntries = 500;
const maxSnapshotBytes = 2_000_000;

export const workspaceSiteSchema = z.enum(["chery", "sain"]);
export type WorkspaceSite = z.infer<typeof workspaceSiteSchema>;

export const workspaceKeySchema = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,119}$/u)
  .refine(key => !Object.hasOwn(Object.prototype, key));

function managedImageId(value: string) {
  const path = value.startsWith(mediaOrigin) ? value.slice(mediaOrigin.length) : value;
  if (!path.startsWith(ADMIN_IMAGE_PATH)) return null;
  const id = path.slice(ADMIN_IMAGE_PATH.length);
  return ADMIN_IMAGE_ID.test(id) ? id.toLowerCase() : null;
}

function localAssetPath(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || /[\s\p{Cc}\\?#]/u.test(value) || /%(?:2f|5c|25)/iu.test(value)) {
    return null;
  }
  try {
    const decoded = decodeURIComponent(value);
    if (/[\p{Cc}\\?#]/u.test(decoded) || decoded.toLowerCase().startsWith(ADMIN_IMAGE_PATH) ||
      decoded.split("/").some(segment => segment === "." || segment === "..")) return null;
    const path = new URL(value, mediaOrigin).pathname;
    return path.length <= maxAssetPathLength ? path : null;
  } catch {
    return null;
  }
}

const image = z.string().max(maxAssetPathLength).transform((value, ctx) => {
  const id = managedImageId(value);
  if (id) return `${mediaOrigin}${ADMIN_IMAGE_PATH}${id}`;
  const path = localAssetPath(value);
  if (path && /\.(?:avif|gif|jpe?g|png|webp)$/iu.test(path)) return path;
  ctx.addIssue({ code: "custom", message: "Зургийн замыг шалгана уу." });
  return z.NEVER;
});

const brochure = z.string().max(maxAssetPathLength).transform((value, ctx) => {
  const path = localAssetPath(value);
  if (path && /\.pdf$/iu.test(path)) return path;
  ctx.addIssue({ code: "custom", message: "Брошюрын PDF замыг шалгана уу." });
  return z.NEVER;
});

const video = z.string().max(maxAssetPathLength).transform(value => {
  const id = workspaceHeroVideoId(value);
  return id ? mediaOrigin + workspaceHeroVideoPath(id) : value;
}).refine((value) => {
  if (workspaceHeroVideoId(value)) return true;
  const path = localAssetPath(value);
  if (path) return /\.(mp4|webm)$/iu.test(path);
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && /^[a-z\d-]+\.public\.blob\.vercel-storage\.com$/iu.test(url.hostname) &&
    !url.port && !url.username && !url.password && !url.search && !url.hash && /\.(mp4|webm)$/iu.test(url.pathname);
}, "MP4 эсвэл WebM бичлэг сонгоно уу.");

function translation(maxLength: number) {
  const text = z.string().max(maxLength).refine(value => value.trim().length > 0);
  return z.strictObject({ mn: text.optional(), en: text.optional() }).refine(value => Boolean(value.mn || value.en));
}

export const workspaceEntrySchema = z.strictObject({
  kind: z.enum(["model", "news", "showroom", "offer", "hero"]),
  title: translation(250).optional(),
  description: translation(5000).optional(),
  priceMnt: z.number().int().nonnegative().optional(),
  image: image.optional(),
  gallery: z.array(image).max(12).optional(),
  brochure: brochure.optional(),
  video: video.nullable().optional(),
  mobileImage: image.optional(),
  heroModel: z.enum(Object.keys(cheryHeroModels) as (keyof typeof cheryHeroModels)[]).optional(),
  position: z.number().int().min(1).max(99).optional(),
  hidden: z.boolean().optional(),
}).refine(entry => {
  if (entry.kind === "hero") {
    return entry.priceMnt === undefined && entry.brochure === undefined && entry.gallery === undefined &&
      Object.values(entry.title ?? {}).every(text => text.length <= 100) &&
      Object.values(entry.description ?? {}).every(text => text.length <= 240);
  }
  if (entry.mobileImage !== undefined || entry.heroModel !== undefined || entry.position !== undefined ||
    entry.hidden !== undefined || workspaceHeroVideoId(entry.video)) return false;
  return entry.kind === "model" || entry.kind === "offer" || (entry.priceMnt === undefined && entry.brochure === undefined);
});

export type WorkspaceEntry = z.infer<typeof workspaceEntrySchema>;

const snapshotSchema = z.strictObject({
  version: z.uuid(),
  entries: z.record(workspaceKeySchema, workspaceEntrySchema),
});

export type WorkspaceSnapshot = z.infer<typeof snapshotSchema>;

type Transaction = Prisma.TransactionClient;

function conflict() {
  return new AdminError(409, "Агуулга өөрчлөгдсөн байна. Дэлгэцээ шинэчлээд дахин шалгана уу.");
}

async function workspaceTransaction<T>(db: PrismaClient, operation: (tx: Transaction) => Promise<T>, timeout?: number) {
  try {
    return await db.$transaction(operation, { isolationLevel: "Serializable", timeout });
  } catch (error) {
    if (["P2002", "P2025", "P2034"].includes(safeErrorCode(error))) throw conflict();
    throw error;
  }
}

function parseEntry(value: unknown) {
  const parsed = workspaceEntrySchema.safeParse(value);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map(({ path }) => path.join(".")).filter(Boolean))];
    throw new AdminError(400, ["Агуулгын талбаруудыг шалгана уу.", ...fields].join(" "));
  }
  return parsed.data;
}

export async function saveWorkspaceDraft(
  db: PrismaClient, site: WorkspaceSite, key: string, entry: WorkspaceEntry, revision: string | null, actor: string,
) {
  if (!workspaceKeySchema.safeParse(key).success) throw new AdminError(400, "Агуулгын түлхүүрийг шалгана уу.");
  const parsed = parseEntry(entry);
  if (parsed.kind === "hero") {
    if (site !== "chery" || !workspaceHeroKey(key)) throw new AdminError(400, "Chery-ийн нүүрний слайд сонгоно уу.");
    if (!bundledCheryHeroKeys.includes(key) && (!parsed.title || !parsed.image || !parsed.heroModel)) {
      throw new AdminError(400, "Шинэ слайдад гарчиг, нүүр зураг, загвар оруулна уу.");
    }
  } else if (workspaceHeroKey(key) && site === "chery") {
    throw new AdminError(400, "Энэ бүртгэл нүүрний слайдад хамаарна.");
  }
  const data = { draftJson: JSON.stringify(parsed), revision: randomUUID() };
  return workspaceTransaction(db, async tx => {
    const site_key = { site, key };
    const row = revision === null
      ? await tx.workspaceContent.create({ data: { ...site_key, ...data } })
      : await tx.workspaceContent.update({ where: { site_key, revision }, data });
    await tx.adminAudit.create({ data: { action: "draft", resource: `workspace:${site}`, recordId: key, actor } });
    return row;
  });
}

function decodeSnapshot(release: { id: string; snapshotJson: string }): WorkspaceSnapshot {
  const snapshot = snapshotSchema.parse(JSON.parse(release.snapshotJson));
  if (snapshot.version !== release.id) throw new Error("Workspace release version mismatch");
  return snapshot;
}

export async function readWorkspaceSnapshot(db: Transaction, site: WorkspaceSite): Promise<WorkspaceSnapshot> {
  const current = await db.workspaceSite.findUnique({ where: { site }, select: { releaseId: true } });
  if (!current) return { version: "initial", entries: {} };
  const release = await db.workspaceRelease.findUniqueOrThrow({
    where: { id: current.releaseId, site }, select: { id: true, snapshotJson: true },
  });
  return decodeSnapshot(release);
}

async function publishImages(tx: Transaction, site: WorkspaceSite, entry: WorkspaceEntry) {
  const ids = [...new Set([entry.image, entry.mobileImage, ...(entry.gallery ?? [])].flatMap(value => {
    const id = value ? managedImageId(value) : null;
    return id ? [id] : [];
  }))];
  if (ids.length) {
    if (await tx.adminImage.count({ where: { id: { in: ids }, NOT: { site: cheryHeroVideoSite }, OR: [{ site }, { publishedAt: { not: null } }] } }) !== ids.length) {
      throw new AdminError(400, "Зургийн файл олдсонгүй. Дахин байршуулна уу.");
    }
    await tx.adminImage.updateMany({ where: { id: { in: ids }, publishedAt: null }, data: { publishedAt: new Date() } });
  }
  const videoId = workspaceHeroVideoId(entry.video);
  if (videoId) {
    const file = await tx.adminImage.findUnique({ where: { id: videoId, site: cheryHeroVideoSite }, select: { publishedAt: true } });
    if (!file) throw new AdminError(400, "Бичлэгийн файл олдсонгүй. Дахин байршуулна уу.");
    if (!file.publishedAt) await tx.adminImage.update({ where: { id: videoId }, data: { publishedAt: new Date() } });
  }
}

function validateVisibleHero(entries: WorkspaceSnapshot["entries"]) {
  const keys = new Set([...bundledCheryHeroKeys, ...Object.keys(entries).filter(key => entries[key]?.kind === "hero")]);
  const visible = [...keys].filter(key => entries[key]?.hidden !== true).length;
  if (visible === 0) throw new AdminError(400, "Нүүр хуудсанд дор хаяж нэг слайд харагдах ёстой.");
  if (visible > maxCheryHeroSlides) throw new AdminError(400, "Нүүр хуудсанд 8 хүртэл слайд нийтэлнэ.");
}

async function createRelease(
  tx: Transaction, site: WorkspaceSite, currentVersion: string, entries: WorkspaceSnapshot["entries"], actor: string,
) {
  const snapshot = { version: randomUUID(), entries };
  const snapshotJson = JSON.stringify(snapshot);
  if (Object.keys(entries).length > maxEntries || Buffer.byteLength(snapshotJson) > maxSnapshotBytes) {
    throw new AdminError(400, "Сайтын нийтлэх агуулгын хэмжээ хэтэрсэн байна.");
  }
  await tx.workspaceRelease.create({ data: { id: snapshot.version, site, snapshotJson, actor } });
  if (currentVersion === "initial") {
    await tx.workspaceSite.create({ data: { site, releaseId: snapshot.version } });
  } else {
    await tx.workspaceSite.update({ where: { site, releaseId: currentVersion }, data: { releaseId: snapshot.version } });
  }
  return snapshot;
}

export function publishWorkspaceDraft(db: PrismaClient, site: WorkspaceSite, key: string, revision: string, actor: string) {
  return workspaceTransaction(db, async tx => {
    const site_key = { site, key };
    const draft = await tx.workspaceContent.findUnique({ where: { site_key }, select: { draftJson: true, revision: true } });
    if (!draft?.draftJson || draft.revision !== revision) throw conflict();

    const entry = parseEntry(JSON.parse(draft.draftJson));
    const current = await readWorkspaceSnapshot(tx, site);
    const entries = { ...current.entries, [key]: entry };
    if (entry.kind === "hero") validateVisibleHero(entries);
    await publishImages(tx, site, entry);
    await tx.workspaceContent.update({
      where: { site_key, revision }, data: { publishedJson: JSON.stringify(entry), draftJson: null, revision: randomUUID() },
    });
    const snapshot = await createRelease(tx, site, current.version, entries, actor);
    await tx.adminAudit.create({ data: { action: "publish", resource: `workspace:${site}`, recordId: key, actor } });
    return snapshot;
  });
}

export function discardWorkspaceDraft(db: PrismaClient, site: WorkspaceSite, key: string, revision: string, actor: string) {
  return workspaceTransaction(db, async tx => {
    await tx.workspaceContent.update({
      where: { site_key: { site, key }, revision, draftJson: { not: null } },
      data: { draftJson: null, revision: randomUUID() },
    });
    await tx.adminAudit.create({ data: { action: "discard", resource: `workspace:${site}`, recordId: key, actor } });
  });
}

export function resetWorkspaceEntry(db: PrismaClient, site: WorkspaceSite, key: string, revision: string, actor: string) {
  return workspaceTransaction(db, async tx => {
    const current = await readWorkspaceSnapshot(tx, site);
    if (!Object.hasOwn(current.entries, key)) throw conflict();
    const entries = { ...current.entries };
    delete entries[key];
    if (current.entries[key]?.kind === "hero") validateVisibleHero(entries);
    await tx.workspaceContent.update({
      where: { site_key: { site, key }, revision },
      data: { publishedJson: null, revision: randomUUID() },
    });
    const snapshot = await createRelease(tx, site, current.version, entries, actor);
    await tx.adminAudit.create({ data: { action: "reset", resource: `workspace:${site}`, recordId: key, actor } });
    return snapshot;
  });
}

export function restoreWorkspaceRelease(db: PrismaClient, site: WorkspaceSite, id: string, expectedCurrentReleaseId: string, actor: string) {
  return workspaceTransaction(db, async tx => {
    const current = await readWorkspaceSnapshot(tx, site);
    if (current.version !== expectedCurrentReleaseId) throw conflict();
    const previous = id === "initial" ? null : await tx.workspaceRelease.findUnique({
      where: { id, site }, select: { id: true, snapshotJson: true },
    });
    if (!previous && id !== "initial") throw new AdminError(404, "Хувилбар олдсонгүй.");
    const entries: WorkspaceSnapshot["entries"] = previous ? decodeSnapshot(previous).entries : {};

    const snapshot = await createRelease(tx, site, current.version, entries, actor);
    for (const key of new Set([...Object.keys(current.entries), ...Object.keys(entries)])) {
      const entry = entries[key];
      if (JSON.stringify(current.entries[key]) === JSON.stringify(entry)) continue;
      const site_key = { site, key };
      const data = { publishedJson: entry ? JSON.stringify(entry) : null, revision: randomUUID() };
      await tx.workspaceContent.upsert({ where: { site_key }, create: { ...site_key, ...data }, update: data });
    }
    await tx.adminAudit.create({ data: { action: "restore", resource: `workspace:${site}`, recordId: id, actor } });
    return snapshot;
  }, 30_000);
}

export type WorkspaceBuildResult = "pending" | "missing" | "failure";

export async function requestWorkspaceBuild(site: WorkspaceSite): Promise<WorkspaceBuildResult> {
  const raw = site === "chery" ? process.env.CHERY_WORKSPACE_DEPLOY_HOOK : process.env.SAIN_WORKSPACE_DEPLOY_HOOK;
  if (!raw?.trim()) return "missing";
  try {
    const url = new URL(raw);
    if (url.origin !== "https://api.vercel.com" || url.username || url.password || url.hash ||
      !/^\/v1\/integrations\/deploy\/prj_[a-z0-9_-]+\/[a-z0-9_-]+$/iu.test(url.pathname) ||
      (url.search && !/^\?buildCache=(?:true|false)$/u.test(url.search))) return "failure";
    const response = await fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(5000) });
    return response.ok ? "pending" : "failure";
  } catch {
    return "failure";
  }
}
