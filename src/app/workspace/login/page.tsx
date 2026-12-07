import { redirect } from "next/navigation";
import { getWorkspaceSession } from "@/lib/workspace-session";
import WorkspaceLoginForm from "./workspace-login";

export default async function WorkspaceLogin() {
  if (await getWorkspaceSession()) redirect("/workspace");
  return <main id="main-content" className="staff-login"><WorkspaceLoginForm /></main>;
}
