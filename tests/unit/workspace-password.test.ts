import bcrypt from "bcryptjs";
import { afterEach, expect, test, vi } from "vitest";
import { authorizeWorkspacePassword, workspacePasswordKey } from "@/lib/workspace-password";
import { requireWorkspaceOrigin } from "@/lib/workspace-session";

const password = "fixture-password-only-unsafe-for-production";

afterEach(() => vi.unstubAllEnvs());

test("authenticates only the configured workspace admin password", async () => {
  vi.stubEnv("WORKSPACE_ADMIN_PASSWORD_HASH", await bcrypt.hash(password, 10));
  expect(await authorizeWorkspacePassword("admin", password)).toBe(workspacePasswordKey());
  expect(await authorizeWorkspacePassword("admin", "wrong")).toBeNull();
  expect(await authorizeWorkspacePassword("editor", password)).toBeNull();
});

test("a password rotation invalidates the previous session key", async () => {
  vi.stubEnv("WORKSPACE_ADMIN_PASSWORD_HASH", await bcrypt.hash(password, 10));
  const before = workspacePasswordKey();
  vi.stubEnv("WORKSPACE_ADMIN_PASSWORD_HASH", await bcrypt.hash("replacement-fixture-password", 10));
  expect(workspacePasswordKey()).not.toBe(before);
  vi.stubEnv("WORKSPACE_ADMIN_PASSWORD_HASH", "");
  expect(workspacePasswordKey()).toBeNull();
  expect(await authorizeWorkspacePassword("admin", password)).toBeNull();
});

test("workspace writes use the actual allowed host and matching browser origin", () => {
  vi.stubEnv("WORKSPACE_URL", "https://admin.sainmotors.mn");
  vi.stubEnv("WORKSPACE_FALLBACK_URL", "https://jetour.mn");
  const request = (host: string, origin: string, fetchSite = "same-origin") =>
    new Request("http://127.0.0.1:3000/api/workspace/auth", {
      method: "POST", headers: { host, origin, "sec-fetch-site": fetchSite },
    });
  expect(requireWorkspaceOrigin(request("jetour.mn", "https://jetour.mn"))).toBe("https://jetour.mn");
  expect(requireWorkspaceOrigin(request("admin.sainmotors.mn", "https://admin.sainmotors.mn"))).toBe("https://admin.sainmotors.mn");
  expect(() => requireWorkspaceOrigin(request("jetour.mn", "https://admin.sainmotors.mn"))).toThrow();
  expect(() => requireWorkspaceOrigin(request("jetour.mn", "https://jetour.mn", "cross-site"))).toThrow();
  expect(() => requireWorkspaceOrigin(request("other.example", "https://other.example"))).toThrow();
});
