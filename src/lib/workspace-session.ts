import { cache } from "react";
import { cookies, headers } from "next/headers";
import { decode, encode } from "next-auth/jwt";
import { z } from "zod";
import { db } from "./db";
import { AdminError } from "./admin-error";
import { grantsFor, hasWorkspaceAccess, ownerGrants, workspaceEmail, type Permission, type WorkspaceSite } from "./workspace-access";
import { workspaceAdminUsername, workspacePasswordKey } from "./workspace-password";

const identity = z.object({ email: workspaceEmail, subject: z.uuid() });
const sessionToken = identity.extend({ purpose: z.literal("workspace"), assurance: z.literal("aal2") });
const passwordToken = z.object({ purpose: z.literal("workspace-owner-password"), key: z.string().length(64) });
const setupToken = identity.extend({ purpose: z.literal("workspace-mfa"), accessToken: z.string().min(1), factorId: z.uuid() });
const sessionSeconds = 3600;
const setupSeconds = 300;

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

async function startWorkspaceSession(claims: z.infer<typeof sessionToken> | z.infer<typeof passwordToken>) {
  const jar = await cookies();
  const token = await encode({ token: claims, secret: sessionSecret(), maxAge: sessionSeconds });
  jar.set(cookieName("sain-workspace"), token, cookieOptions(sessionSeconds));
  jar.set(cookieName("sain-mfa"), "", cookieOptions(0));
}

export function writeWorkspaceSession(value: z.infer<typeof identity>) {
  return startWorkspaceSession({ ...value, purpose: "workspace", assurance: "aal2" });
}

export function writeWorkspacePasswordSession(key: string) {
  return startWorkspaceSession({ purpose: "workspace-owner-password", key });
}

export async function writeWorkspaceChallenge(value: Omit<z.infer<typeof setupToken>, "purpose">) {
  const token = await encode({ token: { ...value, purpose: "workspace-mfa" }, secret: sessionSecret(), maxAge: setupSeconds });
  (await cookies()).set(cookieName("sain-mfa"), token, cookieOptions(setupSeconds));
}

async function readToken(key: string) {
  const token = (await cookies()).get(cookieName(key))?.value;
  if (!token) return null;
  try { return await decode({ token, secret: sessionSecret() }); } catch { return null; }
}

export async function readWorkspaceChallenge() {
  const pending = setupToken.safeParse(await readToken("sain-mfa"));
  if (!pending.success) throw new AdminError(401, "Нэвтрэх үйлдлийг дахин эхлүүлнэ үү.");
  return pending.data;
}

export async function clearWorkspaceCookies() {
  const jar = await cookies();
  for (const key of ["sain-workspace", "sain-mfa"]) jar.set(cookieName(key), "", cookieOptions(0));
}

export async function workspaceMember(email: string, subject?: string) {
  const owner = workspaceEmail.safeParse(process.env.WORKSPACE_OWNER_EMAIL);
  const isOwner = owner.success && owner.data === email;
  const row = await db.workspaceMember.findUnique({ where: { email } });
  if ((!row && !isOwner) || (row?.subject && subject && row.subject !== subject) || (!isOwner && !row?.enabled)) return null;
  let configured: unknown;
  try { configured = JSON.parse(row?.grantsJson ?? "{}"); } catch { configured = {}; }
  const grants = isOwner ? ownerGrants : grantsFor(configured);
  if (!Object.keys(grants).length) return null;
  return { email, grants, isOwner, subject: row?.subject ?? null };
}

export async function bindWorkspaceIdentity(email: string, subject: string) {
  const member = await workspaceMember(email, subject);
  if (!member) throw new AdminError(403, "Энэ бүртгэлд нэгдсэн самбарын эрх байхгүй.");
  if (member.subject) return;
  if (member.isOwner) {
    await db.workspaceMember.upsert({
      where: { email }, create: { email, subject, grantsJson: "{}" }, update: {},
    });
  }
  await db.workspaceMember.updateMany({ where: { email, subject: null, enabled: true }, data: { subject } });
  if ((await workspaceMember(email, subject))?.subject !== subject) throw new AdminError(403, "Бүртгэлийн эрх өөрчлөгдсөн байна.");
}

export const getWorkspaceSession = cache(async () => {
  const host = (await headers()).get("host")?.toLowerCase();
  if (!host || !originForHost(host)) return null;
  const token = await readToken("sain-workspace");
  const password = passwordToken.safeParse(token);
  if (password.success && password.data.key === workspacePasswordKey()) {
    return { email: workspaceAdminUsername, grants: ownerGrants, isOwner: true, subject: null };
  }
  const session = sessionToken.safeParse(token);
  return session.success ? workspaceMember(session.data.email, session.data.subject) : null;
});

export const workspaceAdminContext = cache(async () => {
  const [staff, dedicatedHost] = await Promise.all([getWorkspaceSession(), onWorkspaceHost()]);
  return { staff, workspace: dedicatedHost || Boolean(staff) };
});

export async function requireWorkspaceSession(site?: WorkspaceSite, permission?: Permission) {
  const member = await getWorkspaceSession();
  if (!member) throw new AdminError(401, "Нэгдсэн самбарт дахин нэвтэрнэ үү.");
  if (site && permission && !hasWorkspaceAccess(member.grants, site, permission)) {
    throw new AdminError(403, "Энэ үйлдлийг хийх эрх олгогдоогүй.");
  }
  return member;
}
