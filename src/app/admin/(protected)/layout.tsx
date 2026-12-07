import "./admin.css";
import { canAdmin, requireAdminPage } from "@/lib/admin-guard";
import { onWorkspaceHost } from "@/lib/workspace-session";
import AdminShell from "./admin-shell";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const [session, workspace, showLeads] = await Promise.all([requireAdminPage(), onWorkspaceHost(), canAdmin("leads")]);
  return <AdminShell username={session.user?.name ?? "admin"} workspace={workspace} showLeads={showLeads}>{children}</AdminShell>;
}
