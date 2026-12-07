import { z } from "zod";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson } from "@/lib/admin-http";
import { clientIp } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";
import { workspaceEmail } from "@/lib/workspace-access";
import { authorizeWorkspacePassword, workspaceAdminUsername } from "@/lib/workspace-password";
import { confirmWorkspaceFactor, registerWorkspaceAccount, requireWorkspaceEmailConfirmation, signInWorkspaceAccount, workspaceFactor } from "@/lib/workspace-auth-provider";
import {
  bindWorkspaceIdentity, clearWorkspaceCookies, readWorkspaceChallenge, requireWorkspaceOrigin,
  workspaceMember, writeWorkspaceChallenge, writeWorkspacePasswordSession, writeWorkspaceSession,
} from "@/lib/workspace-session";

const password = z.string().min(12).max(128);
const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("password"), username: z.string().trim().max(64), password: z.string().min(1).max(72) }),
  z.object({ action: z.literal("register"), email: workspaceEmail, password }),
  z.object({ action: z.literal("start"), email: workspaceEmail, password: z.string().min(1).max(128) }),
  z.object({ action: z.literal("verify"), code: z.string().regex(/^\d{6}$/) }),
  z.object({ action: z.literal("logout") }),
]);
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  try {
    const origin = requireWorkspaceOrigin(request);
    const result = action.safeParse(await readAdminJson(request));
    if (!result.success) throw new AdminError(400, "Нэвтрэх мэдээллээ шалгана уу.");
    const data = result.data;
    if (data.action === "logout") {
      await clearWorkspaceCookies();
      return Response.json({ ok: true }, { headers });
    }
    const client = await consumeRateLimit("workspace-auth-ip", clientIp(request.headers), 30, 900000);
    if (!client.allowed) throw new AdminError(429, "Хэт олон удаа оролдлоо. Түр хүлээнэ үү.");
    if (data.action === "password") {
      const limit = await consumeRateLimit("workspace-owner-password", workspaceAdminUsername, 15, 900000);
      if (!limit.allowed) throw new AdminError(429, "Хэт олон удаа оролдлоо. Түр хүлээнэ үү.");
      const key = await authorizeWorkspacePassword(data.username, data.password);
      if (!key) throw new AdminError(401, "Нэвтрэх нэр эсвэл нууц үгээ шалгана уу.");
      await writeWorkspacePasswordSession(key);
      return Response.json({ ok: true }, { headers });
    }
    if (data.action === "verify") {
      const pending = await readWorkspaceChallenge();
      const limit = await consumeRateLimit("workspace-auth-factor", pending.email, 10, 900000);
      if (!limit.allowed) throw new AdminError(429, "Код оруулах хязгаарт хүрлээ. Түр хүлээнэ үү.");
      if (!await workspaceMember(pending.email, pending.subject)) throw new AdminError(403, "Ажилтны эрх өөрчлөгдсөн байна.");
      await confirmWorkspaceFactor(pending.accessToken, pending.factorId, pending.subject, data.code);
      await bindWorkspaceIdentity(pending.email, pending.subject);
      await writeWorkspaceSession({ email: pending.email, subject: pending.subject });
      return Response.json({ ok: true }, { headers });
    }
    const limit = await consumeRateLimit("workspace-auth-account", data.email, 10, 900000);
    if (!limit.allowed) throw new AdminError(429, "Хэт олон удаа оролдлоо. Түр хүлээнэ үү.");
    // Keep registration responses identical for an address with or without permission.
    const member = await workspaceMember(data.email);
    if (data.action === "register") {
      if (member && !member.subject) {
        await registerWorkspaceAccount(data.email, data.password, origin + "/workspace/login");
      }
      return Response.json({ ok: true }, { headers });
    }
    if (!member) throw new AdminError(401, "Нэвтрэх мэдээллээ эсвэл олгосон эрхээ шалгана уу.");
    if (!member.subject) await requireWorkspaceEmailConfirmation();
    const { token, user } = await signInWorkspaceAccount(data.email, data.password);
    if (member.subject && member.subject !== user.id) throw new AdminError(401, "Бүртгэлийн эрхээ шалгана уу.");
    const factor = await workspaceFactor(user, token);
    await writeWorkspaceChallenge({ email: user.email, subject: user.id, accessToken: token, factorId: factor.id });
    return Response.json({ ok: true, enrollment: "enrollment" in factor ? factor.enrollment : null }, { headers });
  } catch (error) {
    return adminFailure(error);
  }
}
