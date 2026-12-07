import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { workspaceAdminContext } from "@/lib/workspace-session";
import { hasWorkspaceAccess, type Permission } from "@/lib/workspace-access";
import { redirect } from "next/navigation";

export async function requireAdminSession(permission: Permission = "edit") {
  const { staff, workspace } = await workspaceAdminContext();
  if (workspace) {
    if (!staff || !hasWorkspaceAccess(staff.grants, "jetour", permission)) {
      return { session: null, error: NextResponse.json({ ok: false, error: "Jetour эрх олгогдоогүй." }, { status: staff ? 403 : 401 }) };
    }
    return { session: { user: { name: staff.email } }, error: null };
  }
  const session = await getServerSession(authOptions);
  if (!session) {
    return { session: null, error: NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }) };
  }
  return { session, error: null };
}

export async function requireAdminPage(permission: Permission = "edit") {
  const result = await requireAdminSession(permission);
  if (result.error) redirect((await workspaceAdminContext()).workspace ? "/workspace" : "/admin/login");
  return result.session;
}

export async function canAdmin(permission: Permission) {
  const { staff, workspace } = await workspaceAdminContext();
  return !workspace || Boolean(staff && hasWorkspaceAccess(staff.grants, "jetour", permission));
}
