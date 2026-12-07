import { expect, test } from "vitest";
import { grantsFor, hasWorkspaceAccess, verifiedWorkspaceSubject } from "@/lib/workspace-access";

test("protects sales information and publishing separately for each site", () => {
  const grants = grantsFor({ jetour: "sales", chery: "editor", sain: "admin" });
  expect(hasWorkspaceAccess(grants, "jetour", "leads")).toBe(true);
  expect(hasWorkspaceAccess(grants, "jetour", "publish")).toBe(false);
  expect(hasWorkspaceAccess(grants, "chery", "edit")).toBe(true);
  expect(hasWorkspaceAccess(grants, "chery", "leads")).toBe(false);
  expect(hasWorkspaceAccess(grants, "chery", "publish")).toBe(false);
  expect(hasWorkspaceAccess(grants, "sain", "publish")).toBe(true);
  expect(hasWorkspaceAccess(grantsFor({}), "sain", "leads")).toBe(false);
});

test("rejects unrecognized roles and site keys", () => {
  expect(grantsFor({ jetour: "owner", unrelated: "admin" })).toEqual({});
});

test("requires Supabase confirmation of AAL2 for the original identity", () => {
  const token = (sub: string, aal: string) => "header." + Buffer.from(JSON.stringify({ sub, aal })).toString("base64url") + ".signature";
  expect(verifiedWorkspaceSubject(token("user-1", "aal1"), "user-1")).toBe(false);
  expect(verifiedWorkspaceSubject(token("user-2", "aal2"), "user-1")).toBe(false);
  expect(verifiedWorkspaceSubject(token("user-1", "aal2"), "user-1")).toBe(true);
  expect(verifiedWorkspaceSubject("broken", "user-1")).toBe(false);
});
