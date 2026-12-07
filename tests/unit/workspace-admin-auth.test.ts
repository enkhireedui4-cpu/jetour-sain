import bcrypt from "bcryptjs";
import { encode } from "next-auth/jwt";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/workspace/auth/route";
import { rejectCrossOrigin } from "@/lib/admin-http";
import { getWorkspaceSession } from "@/lib/workspace-session";

const requestContext = vi.hoisted(() => ({
  cookies: new Map<string, string>(),
  origin: "https://jetour.example",
}));
const staffEmail = "editor@example.test";
const staffId = "a88e16bc-07aa-46c0-94af-982d1791f3de";
const cookieName = "__Host-sain-workspace";
const secret = "workspace-test-secret-for-local-fixtures-only";
const password = "workspace-fixture-only";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: new URL(requestContext.origin).host }),
  cookies: async () => ({
    get: (name: string) => {
      const value = requestContext.cookies.get(name);
      return value ? { value } : undefined;
    },
    set: (name: string, value: string) => requestContext.cookies.set(name, value),
  }),
}));
vi.mock("@/lib/rate-limit", () => ({ consumeRateLimit: async () => ({ allowed: true }) }));
vi.mock("@/lib/db", () => ({
  db: {
    workspaceMember: {
      findUnique: async () => ({ email: "editor@example.test", subject: "a88e16bc-07aa-46c0-94af-982d1791f3de", enabled: true, grantsJson: '{"jetour":"editor"}' }),
    },
  },
}));

function authenticate(input: object, origin = requestContext.origin) {
  return POST(new Request(requestContext.origin + "/api/workspace/auth", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  }));
}

beforeEach(() => {
  vi.stubEnv("WORKSPACE_URL", "https://admin.example");
  vi.stubEnv("WORKSPACE_FALLBACK_URL", requestContext.origin);
  vi.stubEnv("WORKSPACE_SESSION_SECRET", secret);
});

afterEach(() => {
  requestContext.cookies.clear();
  vi.unstubAllEnvs();
});

describe("workspace administrator sign-in", () => {
  it("allows an administrator to edit from the configured fallback host", () => {
    const request = new Request(requestContext.origin + "/api/admin/content/models/example", {
      method: "POST",
      headers: { origin: requestContext.origin, "Sec-Fetch-Site": "same-origin" },
    });
    expect(() => rejectCrossOrigin(request)).not.toThrow();
  });

  it.each([
    { action: "register", email: staffEmail, password },
    { action: "start", email: staffEmail, password },
    { action: "verify", code: "123456" },
  ])("rejects retired $action requests", async (input) => {
    expect((await authenticate(input)).status).toBe(400);
    expect(requestContext.cookies.has(cookieName)).toBe(false);
  });

  it("rejects previously issued employee sessions", async () => {
    requestContext.cookies.set(cookieName, await encode({
      secret,
      token: { purpose: "workspace", assurance: "aal2", email: staffEmail, subject: staffId },
    }));
    expect(await getWorkspaceSession()).toBeNull();
  });

  it("retains administrator access until sign-out", async () => {
    vi.stubEnv("WORKSPACE_ADMIN_PASSWORD_HASH", await bcrypt.hash(password, 10));
    expect((await authenticate({ action: "password", username: "admin", password: "wrong" })).status).toBe(401);
    expect((await authenticate({ action: "password", username: "admin", password }, "https://other.example")).status).toBe(403);
    expect((await authenticate({ action: "password", username: "admin", password })).status).toBe(200);
    expect(await getWorkspaceSession()).not.toBeNull();
    expect((await authenticate({ action: "logout" })).status).toBe(200);
    expect(await getWorkspaceSession()).toBeNull();
  });
});
