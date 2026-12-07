import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-guard";
import { changeLead, leadChange } from "@/lib/admin-leads";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson, rejectCrossOrigin } from "@/lib/admin-http";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const { error, session } = await requireAdminSession("leads");
  if (error) return error;
  try {
    rejectCrossOrigin(req);
    const { id } = await params;
    const data = await readAdminJson(req);
    const parsed = leadChange.safeParse(data && typeof data === "object" && !("action" in data) ? { action: "status", ...data } : data);
    if (!parsed.success) throw new AdminError(400, "Хүсэлтийн өөрчлөлт буруу байна.");
    const lead = await changeLead(db, id, parsed.data, session.user?.name ?? "admin");
    return Response.json({ ok: true, lead }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (failure) {
    return adminFailure(failure);
  }
}
