import { z } from "zod";
import { AdminError } from "./admin-error";
import { verifiedWorkspaceSubject, workspaceEmail } from "./workspace-access";

const factorResponse = z.object({
  id: z.uuid(), factor_type: z.string(), status: z.string(), friendly_name: z.string().nullable().optional(),
});
const authUser = z.object({
  id: z.uuid(), email: workspaceEmail, email_confirmed_at: z.string().min(1),
  factors: z.array(factorResponse).optional(),
});
const authToken = z.object({ access_token: z.string().min(1) });
const friendlyName = "Sain Motors Workspace";

function provider() {
  const url = process.env.WORKSPACE_SUPABASE_URL ?? "";
  const key = process.env.WORKSPACE_SUPABASE_PUBLISHABLE_KEY;
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (!key || !parsed || parsed.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(parsed.hostname)) {
    throw new AdminError(503, "Ажилтны нэвтрэлтийн үйлчилгээг тохируулна уу.");
  }
  return { origin: parsed.origin, key };
}

async function authFetch(path: string, options?: { body?: object; token?: string; method?: string }) {
  const { origin, key } = provider();
  const response = await fetch(origin + "/auth/v1" + path, {
    method: options?.method ?? (options?.body ? "POST" : "GET"),
    headers: {
      apikey: key, "Content-Type": "application/json",
      ...(options?.token ? { Authorization: "Bearer " + options.token } : {}),
    },
    body: options?.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    if (response.status === 429) throw new AdminError(429, "Хэт олон удаа оролдлоо. Түр хүлээнэ үү.");
    if (response.status >= 500) throw new AdminError(503, "Нэвтрэх үйлчилгээ түр холбогдохгүй байна.");
    throw new AdminError(401, "Нууц үг, баталгаажуулалт эсвэл нэг удаагийн кодыг шалгана уу.");
  }
  return response.json().catch(() => null) as Promise<unknown>;
}

export async function requireWorkspaceEmailConfirmation() {
  const settings = z.object({ mailer_autoconfirm: z.literal(false) }).safeParse(await authFetch("/settings"));
  if (!settings.success) throw new AdminError(503, "Ажлын имэйл баталгаажуулах тохиргоог идэвхжүүлнэ үү.");
}

export async function registerWorkspaceAccount(email: string, password: string, returnUrl: string) {
  await requireWorkspaceEmailConfirmation();
  await authFetch("/signup?redirect_to=" + encodeURIComponent(returnUrl), { body: { email, password } });
}

export async function signInWorkspaceAccount(email: string, password: string) {
  const response = authToken.safeParse(await authFetch("/token?grant_type=password", { body: { email, password } }));
  if (!response.success) throw new AdminError(401, "Имэйлээ баталгаажуулж, нууц үгээ шалгана уу.");
  const token = response.data.access_token;
  const user = authUser.safeParse(await authFetch("/user", { token }));
  if (!user.success || user.data.email !== email) throw new AdminError(401, "Имэйлээ баталгаажуулна уу.");
  return { token, user: user.data };
}

export async function workspaceFactor(user: z.infer<typeof authUser>, token: string) {
  const existing = user.factors?.find((factor) => factor.factor_type === "totp" && factor.status === "verified");
  if (existing) return { id: existing.id };
  for (const factor of user.factors ?? []) {
    if (factor.status === "unverified" && factor.factor_type === "totp" && factor.friendly_name === friendlyName) {
      await authFetch("/factors/" + factor.id, { token, method: "DELETE" });
    }
  }
  const body = z.object({ id: z.uuid(), totp: z.object({ secret: z.string().min(8).max(128), qr_code: z.string().max(30000) }) })
    .parse(await authFetch("/factors", { token, body: { factor_type: "totp", friendly_name: friendlyName, issuer: "Sain Motors" } }));
  const qrCode = body.totp.qr_code.startsWith("data:image/svg+xml;")
    ? body.totp.qr_code
    : "data:image/svg+xml;base64," + Buffer.from(body.totp.qr_code).toString("base64");
  return { id: body.id, enrollment: { secret: body.totp.secret, qrCode } };
}

export async function confirmWorkspaceFactor(accessToken: string, factorId: string, subject: string, code: string) {
  const endpoint = "/factors/" + factorId;
  const challenge = z.object({ id: z.uuid() }).parse(await authFetch(endpoint + "/challenge", { token: accessToken, body: {} }));
  const result = authToken.parse(await authFetch(endpoint + "/verify", {
    token: accessToken, body: { challenge_id: challenge.id, code },
  }));
  if (!verifiedWorkspaceSubject(result.access_token, subject)) {
    throw new AdminError(401, "Хоёр дахь шатны баталгаажуулалт хийгдээгүй.");
  }
}
