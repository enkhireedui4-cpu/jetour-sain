import { z } from "zod";
import { AdminError } from "@/lib/admin-error";
import { adminFailure, readAdminJson } from "@/lib/admin-http";
import { clientIp } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";
import { authorizeWorkspacePassword, workspaceAdminUsername } from "@/lib/workspace-password";
import { clearWorkspaceCookies, requireWorkspaceOrigin, writeWorkspacePasswordSession } from "@/lib/workspace-session";

const action = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("password"), username: z.string().trim().min(1).max(64), password: z.string().min(1).max(72) }),
  z.strictObject({ action: z.literal("logout") }),
]);
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  try {
    requireWorkspaceOrigin(request);
    const result = action.safeParse(await readAdminJson(request));
    if (!result.success) throw new AdminError(400, "Нэвтрэх мэдээллээ шалгана уу.");
    const data = result.data;
    if (data.action === "logout") {
      await clearWorkspaceCookies();
      return Response.json({ ok: true }, { headers });
    }
    const client = await consumeRateLimit("workspace-auth-ip", clientIp(request.headers), 30, 900000);
    if (!client.allowed) throw new AdminError(429, "Хэт олон удаа оролдлоо. Түр хүлээнэ үү.");
    const limit = await consumeRateLimit("workspace-owner-password", workspaceAdminUsername, 15, 900000);
    if (!limit.allowed) throw new AdminError(429, "Хэт олон удаа оролдлоо. Түр хүлээнэ үү.");
    const key = await authorizeWorkspacePassword(data.username, data.password);
    if (!key) throw new AdminError(401, "Нэвтрэх нэр эсвэл нууц үгээ шалгана уу.");
    await writeWorkspacePasswordSession(key);
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    return adminFailure(error);
  }
}
