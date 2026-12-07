import { expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ revalidate: vi.fn(), publish: vi.fn(), save: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/admin-guard", () => ({ requireAdminSession: async () => ({ error: null, session: { user: { name: "fixture" } } }) }));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/admin-content", () => ({ publishDraft: mocks.publish, editDraft: mocks.save }));
import { POST } from "@/app/api/admin/content/[kind]/[id]/route";

const params = { params: Promise.resolve({ kind: "models", id: "synthetic" }) };
const version = "65af871e-414e-4dd5-8f26-48bfd6ab8db9";
function request(data: object, origin = "http://localhost") {
  return new Request("http://localhost/api/admin/content/models/synthetic", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

function productionRequest(origin: string, fetchSite = "same-origin") {
  return new Request("http://127.0.0.1:3000/api/admin/content/models/synthetic", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json", "Sec-Fetch-Site": fetchSite },
    body: JSON.stringify({ action: "publish", version }),
  });
}

it("invalidates public model content after publishing a saved draft", async () => {
  const response = await POST(request({ action: "publish", version }), params);
  expect(response.status).toBe(200);
  expect(mocks.revalidate).toHaveBeenCalledWith("/models");
  expect(mocks.revalidate).toHaveBeenCalledWith("/models/[id]", "page");
});

it("leaves public caches alone when saving a draft", async () => {
  mocks.revalidate.mockClear();
  mocks.save.mockResolvedValue({ version });
  const response = await POST(request({ action: "save", payload: {}, version: null, baseUpdatedAt: null }), params);
  expect(response.status).toBe(200);
  expect(mocks.revalidate).not.toHaveBeenCalled();
});

it("rejects a write submitted from another origin", async () => {
  const response = await POST(request({ action: "publish", version }, "https://other.invalid"), params);
  expect(response.status).toBe(403);
});

it("accepts the configured browser origin when Next receives an internal proxy URL", async () => {
  vi.stubEnv("NEXTAUTH_URL", "https://admin.example.test");
  try {
    const response = await POST(request({ action: "publish", version }, "https://admin.example.test"), params);
    expect(response.status).toBe(200);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("accepts the Jetour production site when authentication uses a legacy alias", async () => {
  vi.stubEnv("NEXTAUTH_URL", "https://jetour.sainmotors.mn");
  vi.stubEnv("VERCEL_URL", "jetour-build.vercel.app");
  try {
    const response = await POST(productionRequest("https://jetour.mn"), params);
    expect(response.status).toBe(200);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("rejects browser cross-origin writes from a separately configured alias", async () => {
  vi.stubEnv("NEXTAUTH_URL", "https://jetour.sainmotors.mn");
  try {
    const response = await POST(productionRequest("https://jetour.sainmotors.mn", "cross-site"), params);
    expect(response.status).toBe(403);
  } finally {
    vi.unstubAllEnvs();
  }
});
