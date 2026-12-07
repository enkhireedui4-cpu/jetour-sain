import { cache } from "react";
import { cookies, headers } from "next/headers";
import { decode, encode } from "next-auth/jwt";
import { z } from "zod";
import { AdminError } from "./admin-error";
import { workspaceAdminUsername, workspacePasswordKey } from "./workspace-password";

const passwordToken = z.object({ purpose: z.literal("workspace-owner-password"), key: z.string().length(64) });
const sessionSeconds = 3600;

export function workspaceOrigin() {
  const configured = process.env.WORKSPACE_URL || "https://admin.sainmotors.mn";
  if (!URL.canParse(configured)) throw new AdminError(503, "Нэгдсэн самбарын хаягийг тохируулна уу.");
  return new URL(configured).origin;
}

function originForHost(host: string) {
  const primary = workspaceOrigin();
  if (host === new URL(primary).host) return primary;
  const alternate = process.env.WORKSPACE_FALLBACK_URL;
  if (alternate && URL.canParse(alternate)) {
    const parsed = new URL(alternate);
    if (host === parsed.host && parsed.protocol === new URL(primary).protocol) return parsed.origin;
  }
  return null;
}

export function requireWorkspaceOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  const host = (request.headers.get("host") ?? new URL(request.url).host).toLowerCase();
  const origin = originForHost(host);
  if (!origin || request.headers.get("origin") !== origin || (fetchSite && fetchSite !== "same-origin")) {
    throw new AdminError(403, "Үйлдлийг нэгдсэн самбараас дахин хийнэ үү.");
  }
  return origin;
}

export async function onWorkspaceHost() {
  const host = (await headers()).get("host");
  return host !== null && host.toLowerCase() === new URL(workspaceOrigin()).host;
}

function sessionSecret() {
  const secret = process.env.WORKSPACE_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new AdminError(503, "Нэгдсэн самбарын нэвтрэлтийг тохируулна уу.");
  return secret;
}

function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure: workspaceOrigin().startsWith("https://"), sameSite: "strict" as const, path: "/", maxAge };
}
function cookieName(key: string) {
  return (workspaceOrigin().startsWith("https://") ? "__Host-" : "") + key;
}

export async function writeWorkspacePasswordSession(key: string) {
  const token = await encode({
    token: { purpose: "workspace-owner-password", key },
    secret: sessionSecret(),
    maxAge: sessionSeconds,
  });
  (await cookies()).set(cookieName("sain-workspace"), token, cookieOptions(sessionSeconds));
}

async function readToken() {
  const token = (await cookies()).get(cookieName("sain-workspace"))?.value;
  if (!token) return null;
  try { return await decode({ token, secret: sessionSecret() }); } catch { return null; }
}

export async function clearWorkspaceCookies() {
  const jar = await cookies();
  for (const key of ["sain-workspace", "sain-mfa"]) jar.set(cookieName(key), "", cookieOptions(0));
}

export const getWorkspaceSession = cache(async () => {
  const host = (await headers()).get("host")?.toLowerCase();
  if (!host || !originForHost(host)) return null;
  const password = passwordToken.safeParse(await readToken());
  if (!password.success || password.data.key !== workspacePasswordKey()) return null;
  return { username: workspaceAdminUsername };
});

export const workspaceAdminContext = cache(async () => {
  const [admin, dedicatedHost] = await Promise.all([getWorkspaceSession(), onWorkspaceHost()]);
  return { admin, workspace: dedicatedHost || Boolean(admin) };
});

export async function requireWorkspaceSession() {
  const admin = await getWorkspaceSession();
  if (!admin) throw new AdminError(401, "Нэгдсэн самбарт дахин нэвтэрнэ үү.");
  return admin;
}
