import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { confirmWorkspaceFactor, registerWorkspaceAccount } from "@/lib/workspace-auth-provider";

const subject = "aa2ea241-fed7-4605-8e4f-ca14b86c5240";
const factor = "fc2134c1-2a49-4b6f-83a9-25bd1ff5ffe3";
const challengeId = "bf0c1619-440b-4142-9cc9-25efa47c290a";
const token = (aal: string) => "header." + Buffer.from(JSON.stringify({ aal, sub: subject })).toString("base64url") + ".signature";

beforeEach(() => {
  vi.stubEnv("WORKSPACE_SUPABASE_URL", "https://fixture.supabase.co");
  vi.stubEnv("WORKSPACE_SUPABASE_PUBLISHABLE_KEY", "fixture-publishable");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("blocks registration when the provider automatically confirms email addresses", async () => {
  const provider = vi.fn().mockResolvedValue(Response.json({ mailer_autoconfirm: true }));
  vi.stubGlobal("fetch", provider);
  await expect(registerWorkspaceAccount("staff@example.test", "fixture password only", "https://admin.sainmotors.mn/workspace/login"))
    .rejects.toMatchObject({ status: 503 });
  expect(provider.mock.calls.map(([url]) => new URL(url).pathname)).toEqual(["/auth/v1/settings"]);
});

test("requires a verified TOTP exchange to reach AAL2", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({ id: challengeId }))
    .mockResolvedValueOnce(Response.json({ access_token: token("aal1") }))
    .mockResolvedValueOnce(Response.json({ id: challengeId }))
    .mockResolvedValueOnce(Response.json({ access_token: token("aal2") })));
  await expect(confirmWorkspaceFactor("fixture-first-factor", factor, subject, "123456"))
    .rejects.toMatchObject({ status: 401 });
  await expect(confirmWorkspaceFactor("fixture-first-factor", factor, subject, "234567"))
    .resolves.toBeUndefined();
});
