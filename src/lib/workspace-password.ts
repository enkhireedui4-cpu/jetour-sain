import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";

export const workspaceAdminUsername = "admin";

function passwordHash() {
  const hash = process.env.WORKSPACE_ADMIN_PASSWORD_HASH?.trim();
  return hash && /^\$2[aby]\$(?:10|11|12|13|14)\$[./A-Za-z0-9]{53}$/.test(hash) ? hash : null;
}

function sessionKey(hash: string) {
  return createHash("sha256").update(hash).digest("hex");
}

export function workspacePasswordKey() {
  const hash = passwordHash();
  return hash ? sessionKey(hash) : null;
}

export async function authorizeWorkspacePassword(username: string, password: string) {
  const hash = passwordHash();
  if (!hash || !password || Buffer.byteLength(password) > 72) return null;
  const matches = await bcrypt.compare(password, hash);
  return matches && username === workspaceAdminUsername ? sessionKey(hash) : null;
}
