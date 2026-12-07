import { z } from "zod";
import { db } from "./db";
import { AdminError } from "./admin-error";
import { readAdminBody } from "./admin-http";
import { changeLead, leadStatus, listLeads, type AdminLead } from "./admin-leads";
import { workspaceEmail, type WorkspaceSite } from "./workspace-access";
import { workspaceMember } from "./workspace-session";

const remoteSite = z.enum(["chery", "sain"]);
type RemoteSite = z.infer<typeof remoteSite>;
const remoteRow = z.object({
  id: z.uuid(),
  name: z.string().nullable(), phone: z.string().nullable(), email: z.string().nullish(),
  model: z.string().nullable(), branch: z.string().nullable(), source: z.string().nullable(),
  message: z.string().nullable(), status: z.string().nullable(), createdAt: z.iso.datetime({ offset: true }),
});
type RemoteRow = z.infer<typeof remoteRow>;
const payload = z.object({ rows: z.array(remoteRow).max(50), total: z.number().int().nonnegative() });
const pageSize = 24;
const date = z.iso.date();
export const workspaceLeadFilters = z.object({
  offset: z.coerce.number().int().min(0).max(10_000).catch(0),
  view: z.enum(["active", "archive"]).catch("active"),
  model: z.string().trim().max(100).optional().catch(undefined),
  branch: z.string().trim().max(200).optional().catch(undefined),
  from: date.optional().catch(undefined), to: date.optional().catch(undefined),
});
export type LeadFilters = z.infer<typeof workspaceLeadFilters>;
export const workspaceLeadChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("archive") }),
  z.object({ action: z.literal("restore") }),
  z.object({ action: z.literal("status"), status: leadStatus }),
  z.object({
    action: z.literal("details"),
    assignedTo: z.union([workspaceEmail, z.literal("")]), note: z.string().trim().max(2000),
    expected: z.object({ assignedTo: z.string().nullable(), note: z.string().nullable(), revision: z.string().nullable() }),
  }),
]);
type LeadChange = z.infer<typeof workspaceLeadChange>;
type LeadState = { assignedTo: string | null; note: string | null; status: string | null; revision: string; archivedAt: Date | null };
export type WorkspaceLead = Omit<RemoteRow, "email" | "status"> & {
  status: string; email: string | null; assignedTo: string | null; note: string | null; revision: string | null;
};
type Batch = { rows: WorkspaceLead[]; next: number | null };
const endpoints: Record<RemoteSite, string> = {
  chery: "https://chery.mn/api/workspace/leads",
  sain: "https://uzffaelpmhwffcuiqgjq.supabase.co/functions/v1/workspace-leads",
};

async function remoteLeads(site: RemoteSite, params: Record<string, string>) {
  const prefix = site.toUpperCase() + "_WORKSPACE_";
  const token = process.env[prefix + "TOKEN"];
  if (!token || token.length < 32) throw new AdminError(503, "Энэ сайтын хүсэлтийн холболтыг хараахан тохируулаагүй.");
  const url = new URL(process.env[prefix + "LEADS_URL"] || endpoints[site]);
  const expected = new URL(endpoints[site]);
  const validHost = url.hostname === expected.hostname || (site === "chery" && url.hostname === "www.chery.mn");
  if (!validHost || url.pathname !== expected.pathname || url.protocol !== "https:" || url.port || url.username || url.password || url.hash) {
    throw new AdminError(503, "Хүсэлтийн серверийн хаяг буруу байна.");
  }
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new AdminError(503, "Эх сайтын хүсэлтийн сервис түр холбогдохгүй байна.");
  const body: unknown = await readAdminBody(response, 512 * 1024).then((bytes) => JSON.parse(bytes.toString("utf8"))).catch(() => null);
  const result = payload.safeParse(body);
  if (!result.success) throw new AdminError(502, "Хүсэлтийн өгөгдлийн бүтэц таарахгүй байна.");
  return result.data;
}

function sourceFilters(filters: LeadFilters, site: RemoteSite) {
  const query: Record<string, string> = {};
  if (filters.model) query.model = filters.model;
  if (filters.branch) query.branch = filters.branch;
  if (filters.from) query.from = new Date(filters.from + "T00:00:00+08:00").toISOString();
  if (filters.to) query.to = new Date(Date.parse(filters.to + "T00:00:00+08:00") + 86400000 - (site === "chery" ? 1 : 0)).toISOString();
  return query;
}

function remoteView(row: RemoteRow, state?: LeadState): WorkspaceLead {
  return {
    ...row, email: row.email ?? null, status: state?.status ?? row.status ?? "new",
    assignedTo: state?.assignedTo ?? null, note: state?.note ?? null, revision: state?.revision ?? null,
  };
}

function jetourView(row: AdminLead): WorkspaceLead {
  return {
    id: row.id, name: row.name, phone: row.phone, email: row.email, model: row.modelName ?? row.modelId,
    branch: row.branch, source: row.source, message: row.message, status: row.status, createdAt: row.createdAt.toISOString(),
    assignedTo: row.assignedTo, note: row.adminNote, revision: null,
  };
}

export async function workspaceLeads(site: WorkspaceSite, filters: LeadFilters): Promise<Batch> {
  if (site === "jetour") {
    const { rows, total, pageSize: size } = await listLeads(db, {
      ...filters, page: Math.floor(filters.offset / 40) + 1,
    });
    return { rows: rows.map(jetourView), next: filters.offset + size < total ? filters.offset + size : null };
  }
  const query = sourceFilters(filters, site);
  if (filters.view === "archive") {
    const states = await db.workspaceLeadState.findMany({
      where: { site, archivedAt: { not: null } }, orderBy: [{ archivedAt: "desc" }, { recordId: "desc" }],
      skip: filters.offset, take: pageSize + 1,
    });
    const ids = states.slice(0, pageSize).map((state) => state.recordId);
    const { rows } = ids.length ? await remoteLeads(site, { ...query, ids: ids.join(","), limit: String(pageSize) }) : { rows: [] };
    const byId = new Map(rows.map((row) => [row.id, row] as const));
    return { rows: states.slice(0, pageSize).flatMap((state) => {
      const row = byId.get(state.recordId);
      return row ? [remoteView(row, state)] : [];
    }), next: states.length > pageSize && filters.offset + pageSize <= 10000 ? filters.offset + pageSize : null };
  }

  const response = await remoteLeads(site, { ...query, limit: String(pageSize), offset: String(filters.offset) });
  const states = await db.workspaceLeadState.findMany({ where: { site, recordId: { in: response.rows.map(({ id }) => id) } } });
  const byId = new Map(states.map((state) => [state.recordId, state]));
  const rows = response.rows.flatMap((row) => {
    const state = byId.get(row.id);
    return state?.archivedAt ? [] : [remoteView(row, state)];
  });
  return { rows, next: filters.offset + pageSize < response.total && filters.offset + pageSize <= 10000 ? filters.offset + pageSize : null };
}

export async function updateWorkspaceLead(site: WorkspaceSite, id: string, change: LeadChange, actor: string) {
  if (change.action === "details" && change.assignedTo) {
    const owner = await workspaceMember(change.assignedTo);
    if (!owner?.grants[site] || owner.grants[site] === "editor") throw new AdminError(400, "Хариуцагчид энэ сайтын хүсэлтийн эрх байх ёстой.");
  }
  if (site === "jetour") {
    const input = change.action === "details"
      ? { action: change.action, assignedTo: change.assignedTo, adminNote: change.note,
          expected: { assignedTo: change.expected.assignedTo, adminNote: change.expected.note } }
      : change;
    return jetourView(await changeLead(db, id, input, actor));
  }
  if (!z.uuid().safeParse(id).success) throw new AdminError(404, "Хүсэлт олдсонгүй.");
  const source = (await remoteLeads(site, { ids: id, limit: "1" })).rows[0];
  if (!source || source.id !== id) throw new AdminError(404, "Хүсэлт олдсонгүй.");
  return db.$transaction(async (tx) => {
    const key = { site, recordId: id };
    const where = { site_recordId: key };
    const current = await tx.workspaceLeadState.findUnique({ where });
    if ((change.action === "archive" && current?.archivedAt) || (change.action === "restore" && !current?.archivedAt)) return remoteView(source, current ?? undefined);
    if (current?.archivedAt && change.action !== "restore") throw new AdminError(409, "Хүсэлтийг эхэлж архиваас сэргээнэ үү.");
    if (change.action === "details" && (current?.revision ?? null) !== change.expected.revision) {
      throw new AdminError(409, "Хүсэлт өөрчлөгдсөн байна. Дэлгэцээ шинэчилнэ үү.");
    }
    const values = {
      revision: crypto.randomUUID(),
      ...(change.action === "archive" ? { archivedAt: new Date() } : {}),
      ...(change.action === "restore" ? { archivedAt: null } : {}),
      ...(change.action === "status" ? { status: change.status } : {}),
      ...(change.action === "details" ? { assignedTo: change.assignedTo || null, note: change.note || null } : {}),
    };
    const next = current
      ? await tx.workspaceLeadState.update({ where: { ...where, revision: current.revision }, data: values })
      : await tx.workspaceLeadState.create({ data: { ...key, ...values } });
    await tx.adminAudit.create({ data: { actor, action: change.action, resource: site + ".lead", recordId: id } });
    return remoteView(source, next);
  }, { isolationLevel: "Serializable" });
}
