import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { type ContentKind, draftInput, modelPayload, newsPayload, offerPayload } from "./admin-content-fields";
import { AdminError } from "./admin-error";
import { referencedAdminImages } from "./admin-image";
import { validateDetailsUpdate, workspaceAssetPath } from "./admin-model-fields";

const schemas = { models: modelPayload, news: newsPayload, offers: offerPayload };
type Transaction = Prisma.TransactionClient;

function parsePayload<T extends ContentKind>(kind: T, value: unknown): z.infer<(typeof schemas)[T]> {
  const result = schemas[kind].safeParse(value);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map(({ path }) => path.join(".")))].filter(Boolean);
    throw new AdminError(400, "Талбарын утгыг шалгана уу. " + fields.join(", "));
  }
  return result.data as z.infer<(typeof schemas)[T]>;
}

export function getLiveContent(db: Transaction, kind: ContentKind, id: string) {
  switch (kind) {
    case "models": return db.carModel.findUnique({ where: { id } });
    case "news": return db.newsArticle.findUnique({ where: { id } });
    case "offers": return db.promotion.findUnique({ where: { id } });
  }
}

function contentConflict() {
  return new AdminError(409, "Агуулга өөрчлөгдсөн байна. Дэлгэцээ шинэчлээд дахин шалгана уу.");
}

export async function editDraft(db: PrismaClient, kind: ContentKind, id: string, input: z.infer<typeof draftInput>, actor: string) {
  const payload = parsePayload(kind, input.payload);
  return db.$transaction(async (tx) => {
    const key = { kind, recordId: id };
    const [live, draft] = await Promise.all([
      getLiveContent(tx, kind, id),
      tx.adminDraft.findUnique({ where: { kind_recordId: key } }),
    ]);
    if ((draft?.version ?? null) !== input.version || (live?.updatedAt.toISOString() ?? null) !== input.baseUpdatedAt) {
      throw contentConflict();
    }
    if (kind === "models") {
      const model = modelPayload.parse(payload);
      const previous = live && "heroImage" in live ? live : null;
      validateDetailsUpdate(model.detailsJson, previous?.detailsJson);
      validateAssetChange(model.heroImage, previous?.heroImage);
      if (!model.name.trim()) throw new AdminError(400, "Загварын нэрийг оруулна уу.");
    } else if (kind === "news") {
      const article = newsPayload.parse(payload);
      const previous = live && "slug" in live ? live : null;
      if (!article.title.trim()) throw new AdminError(400, "Мэдээний гарчиг оруулна уу.");
      validateAssetChange(article.image, previous?.image);
      const conflict = await tx.newsArticle.findUnique({ where: { slug: article.slug }, select: { id: true } });
      if (conflict && conflict.id !== id) throw new AdminError(409, "Энэ холбоосыг өөр мэдээнд ашигласан байна.");
    } else {
      const offer = offerPayload.parse(payload);
      if (!offer.title.trim()) throw new AdminError(400, "Саналын гарчиг оруулна уу.");
      validateAssetChange(offer.poster, live && "poster" in live ? live.poster : undefined);
    }
    const data = {
      payloadJson: JSON.stringify(payload), baseUpdatedAt: live?.updatedAt ?? null,
      version: crypto.randomUUID(), actor,
    };
    if (!draft) return tx.adminDraft.create({ data: { ...key, ...data } });
    return tx.adminDraft.update({ where: { kind_recordId: key, version: draft.version }, data });
  }, { isolationLevel: "Serializable" });
}

function validateAssetChange(value: string, previous?: string) {
  if (value && value !== previous && !workspaceAssetPath(value)) {
    throw new AdminError(400, "Зураг байршуулна уу эсвэл сайтын доторх зургийн зам оруулна уу.");
  }
}

export async function stageRevision(db: PrismaClient, kind: ContentKind, id: string, revisionId: string, actor: string) {
  const key = { kind, recordId: id };
  const [revision, live, draft] = await Promise.all([
    db.adminRevision.findFirst({ where: { id: revisionId, ...key } }),
    getLiveContent(db, kind, id),
    db.adminDraft.findUnique({ where: { kind_recordId: key }, select: { version: true } }),
  ]);
  if (!revision) throw new AdminError(404, "Хувилбар олдсонгүй.");
  if (draft) throw new AdminError(409, "Ноорог байна. Өмнөх хувилбар сонгохын өмнө нооргоо шийднэ үү.");
  return editDraft(db, kind, id, {
    payload: JSON.parse(revision.payloadJson), baseUpdatedAt: live?.updatedAt.toISOString() ?? null, version: null,
  }, actor);
}

export async function publishDraft(db: PrismaClient, kind: ContentKind, id: string, version: string, actor: string) {
  const key = { kind, recordId: id };
  return db.$transaction(async (tx) => {
    const draft = await tx.adminDraft.findUnique({ where: { kind_recordId: key } });
    if (!draft || draft.version !== version) throw contentConflict();
    const live = await getLiveContent(tx, kind, id);
    if ((live?.updatedAt.getTime() ?? null) !== (draft.baseUpdatedAt?.getTime() ?? null)) throw contentConflict();
    const payload: unknown = JSON.parse(draft.payloadJson);
    const validated = parsePayload(kind, payload);
    const imageIds = referencedAdminImages(validated);
    if (imageIds.length > 0) {
      if (await tx.adminImage.count({ where: { id: { in: imageIds }, OR: [{ site: "jetour" }, { publishedAt: { not: null } }] } }) !== imageIds.length) {
        throw new AdminError(400, "Зургийн файл олдсонгүй. Дахин байршуулна уу.");
      }
      if (validated.published) {
        await tx.adminImage.updateMany({ where: { id: { in: imageIds }, publishedAt: null }, data: { publishedAt: new Date() } });
      }
    }
    if (live) {
      await tx.adminRevision.create({ data: {
        ...key, actor, action: "before", payloadJson: JSON.stringify(parsePayload(kind, live)),
      } });
    }
    const where = { id, ...(live ? { updatedAt: live.updatedAt } : {}) };
    switch (kind) {
      case "models": {
        const data = modelPayload.parse(payload);
        if (live) await tx.carModel.update({ where, data });
        else await tx.carModel.create({ data: { id, ...data } });
        break;
      }
      case "news": {
        const data = newsPayload.parse(payload);
        if (data.published && !data.dateIso) throw new AdminError(400, "Мэдээ нийтлэхийн өмнө огноо сонгоно уу.");
        if (live) await tx.newsArticle.update({ where, data });
        else await tx.newsArticle.create({ data: { id, ...data } });
        break;
      }
      case "offers": {
        const data = offerPayload.parse(payload);
        if (live) await tx.promotion.update({ where, data });
        else await tx.promotion.create({ data: { id, ...data } });
        break;
      }
    }
    await tx.adminDraft.delete({ where: { kind_recordId: key, version } });
    return tx.adminRevision.create({ data: { ...key, actor, action: "published", payloadJson: draft.payloadJson } });
  }, { isolationLevel: "Serializable" });
}

export async function discardDraft(db: PrismaClient, kind: ContentKind, id: string, version: string, actor: string) {
  await db.$transaction(async (tx) => {
    const deleted = await tx.adminDraft.deleteMany({ where: { kind, recordId: id, version } });
    if (deleted.count !== 1) throw contentConflict();
    await tx.adminAudit.create({ data: { resource: kind, recordId: id, actor, action: "discard" } });
  });
}
