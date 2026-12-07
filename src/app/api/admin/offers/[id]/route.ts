import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-guard";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const { error } = await requireAdminSession();
  if (error) return error;
  const { id } = await params;
  const offer = await db.promotion.findUnique({ where: { id } });
  if (!offer) return NextResponse.json({ ok: false, error: "Олдсонгүй" }, { status: 404 });
  return NextResponse.json({ ok: true, offer });
}
