import { z } from "zod";

export const workspaceSite = z.enum(["jetour", "chery", "sain"]);
export type WorkspaceSite = z.infer<typeof workspaceSite>;
export const workspaceRole = z.enum(["sales", "editor", "admin"]);
export type WorkspaceRole = z.infer<typeof workspaceRole>;
export const workspaceEmail = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const siteLabels: Record<WorkspaceSite, string> = { jetour: "Jetour", chery: "Chery", sain: "Sain Motors" };
export type Grants = Partial<Record<WorkspaceSite, WorkspaceRole>>;
export type Permission = "leads" | "edit" | "publish";
const permissions: Record<WorkspaceRole, readonly Permission[]> = {
  sales: ["leads"],
  editor: ["edit"],
  admin: ["leads", "edit", "publish"],
};
export const ownerGrants: Grants = { jetour: "admin", chery: "admin", sain: "admin" };

export function grantsFor(value: unknown): Grants {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const grants: Grants = {};
  for (const site of workspaceSite.options) {
    const role = workspaceRole.safeParse((value as Record<string, unknown>)[site]);
    if (role.success) grants[site] = role.data;
  }
  return grants;
}

export function hasWorkspaceAccess(grants: Grants, site: WorkspaceSite, permission: Permission) {
  const role = grants[site];
  return Boolean(role && permissions[role]?.includes(permission));
}

// Only call with an access token returned directly by the configured Supabase MFA endpoint.
export function verifiedWorkspaceSubject(token: string, subject: string) {
  try {
    const [, payload] = token.split(".");
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return z.object({ sub: z.literal(subject), aal: z.literal("aal2") }).safeParse(claims).success;
  } catch {
    return false;
  }
}
