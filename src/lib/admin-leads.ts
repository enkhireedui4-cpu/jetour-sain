import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { AdminError } from "./admin-error";

export const leadStatus = z.enum(["new", "contacted", "closed"]);
const date = z.iso.date();
const pageSize = 40;

export const leadFilters = z.object({
  view: z.enum(["active", "archive"]).catch("active"),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  model: z.string().trim().max(100).optional().catch(undefined),
  source: z.string().trim().max(100).optional().catch(undefined),
  branch: z.string().trim().max(200).optional().catch(undefined),
  status: leadStatus.optional().catch(undefined),
  from: date.optional().catch(undefined),
  to: date.optional().catch(undefined),
});

export const leadChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("archive") }),
  z.object({ action: z.literal("restore") }),
  z.object({ action: z.literal("status"), status: leadStatus }),
  z.object({
    action: z.literal("details"),
    assignedTo: z.string().trim().max(120),
    adminNote: z.string().trim().max(2000),
    expected: z.object({ assignedTo: z.string().max(120).nullable(), adminNote: z.string().max(2000).nullable() }),
  }),
]);

const select = {
  id: true,
  name: true,
  phone: true,
  email: true,
  modelId: true,
  modelName: true,
  source: true,
  branch: true,
  message: true,
  status: true,
  createdAt: true,
  archivedAt: true,
  assignedTo: true,
  adminNote: true,
} satisfies Prisma.LeadSelect;

export type AdminLead = Prisma.LeadGetPayload<{ select: typeof select }>;

export async function listLeads(db: PrismaClient, filters: z.infer<typeof leadFilters>) {
  const where: Prisma.LeadWhereInput = {
    archivedAt: filters.view === "archive" ? { not: null } : null,
    ...(filters.model ? { OR: [{ modelId: filters.model }, { modelName: filters.model }] } : {}),
    ...(filters.source ? { source: filters.source } : {}),
    ...(filters.branch ? { branch: filters.branch } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.from || filters.to ? { createdAt: {
      ...(filters.from ? { gte: new Date(filters.from + "T00:00:00+08:00") } : {}),
      ...(filters.to ? { lte: new Date(filters.to + "T23:59:59.999+08:00") } : {}),
    } } : {}),
  };
  const [rows, total] = await db.$transaction([
    db.lead.findMany({
      where, select, take: pageSize, skip: (filters.page - 1) * pageSize,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    db.lead.count({ where }),
  ]);
  return { rows, total, pageSize };
}

export async function changeLead(db: PrismaClient, id: string, change: z.infer<typeof leadChange>, actor: string) {
  return db.$transaction(async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id }, select });
    if (!lead) throw new AdminError(404, "Хүсэлт олдсонгүй.");
    const { action } = change;
    if (action === "archive" && lead.archivedAt || action === "restore" && !lead.archivedAt) return lead;
    if (action !== "archive" && action !== "restore" && lead.archivedAt) {
      throw new AdminError(409, "Засахаасаа өмнө хүсэлтийг сэргээнэ үү.");
    }

    let data: Prisma.LeadUpdateManyMutationInput;
    switch (action) {
      case "archive": data = { archivedAt: new Date() }; break;
      case "restore": data = { archivedAt: null }; break;
      case "status":
        if (lead.status === change.status) return lead;
        data = { status: change.status };
        break;
      case "details":
        if (lead.assignedTo !== change.expected.assignedTo || lead.adminNote !== change.expected.adminNote) {
          throw new AdminError(409, "Тэмдэглэл эсвэл хариуцсан ажилтан өөрчлөгдсөн байна. Дэлгэцээ шинэчлээд шалгана уу.");
        }
        data = { assignedTo: change.assignedTo || null, adminNote: change.adminNote || null };
        if (lead.assignedTo === data.assignedTo && lead.adminNote === data.adminNote) return lead;
        break;
    }

    const updated = await tx.lead.updateMany({
      where: { id, archivedAt: lead.archivedAt, status: lead.status, assignedTo: lead.assignedTo, adminNote: lead.adminNote },
      data,
    });
    if (updated.count !== 1) throw new AdminError(409, "Хүсэлт өөрчлөгдсөн байна. Дэлгэцээ шинэчилнэ үү.");
    await tx.adminAudit.create({ data: { action, resource: "jetour.lead", recordId: id, actor } });
    return tx.lead.findUniqueOrThrow({ where: { id }, select });
  });
}
