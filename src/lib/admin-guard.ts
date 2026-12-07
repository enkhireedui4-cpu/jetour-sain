import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { workspaceAdminContext } from "@/lib/workspace-session";
import { redirect } from "next/navigation";

export async function requireAdminSession() {
  const { admin, workspace } = await workspaceAdminContext();
  if (workspace) {
    if (!admin) {
      return { session: null, error: NextResponse.json({ ok: false, error: "Нэгдсэн самбарт нэвтэрнэ үү." }, { status: 401 }) };
    }
    return { session: { user: { name: admin.username } }, error: null };
  }
  const session = await getServerSession(authOptions);
  if (!session) {
    return { session: null, error: NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, error: null };
}

export async function requireAdminPage() {
  const result = await requireAdminSession();
  if (result.error) redirect((await workspaceAdminContext()).workspace ? "/workspace" : "/admin/login");
  return result.session;
}

