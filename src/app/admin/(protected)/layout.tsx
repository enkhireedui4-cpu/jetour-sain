import "./admin.css";
import { requireAdminPage } from "@/lib/admin-guard";
import { workspaceAdminContext } from "@/lib/workspace-session";
import AdminShell from "./admin-shell";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const [session, { workspace }] = await Promise.all([requireAdminPage(), workspaceAdminContext()]);
  return <AdminShell username={session.user?.name ?? "admin"} workspace={workspace}>{children}</AdminShell>;
}
