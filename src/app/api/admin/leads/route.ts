import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-guard";
import { leadFilters, listLeads } from "@/lib/admin-leads";
import { adminFailure } from "@/lib/admin-http";

export async function GET(req: Request) {
  const { error } = await requireAdminSession("leads");
  if (error) return error;
  try {
    const filters = leadFilters.parse(Object.fromEntries(new URL(req.url).searchParams));
    const { rows: leads, total, pageSize } = await listLeads(db, filters);
    return NextResponse.json({ ok: true, leads, total, pageSize }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (failure) {
    return adminFailure(failure);
  }
}
