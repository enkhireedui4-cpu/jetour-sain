import { describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";

vi.mock("@/lib/cms", () => ({
  getAllNews: async () => [],
  getAllCarModels: async () => [],
  getAllPromotions: async () => [],
}));

describe("public sitemap", () => {
  it("lists the canonical fleet enquiry page once", async () => {
    const fleet = (await sitemap()).filter(({ url }) => new URL(url).pathname === "/fleet");

    expect(fleet).toHaveLength(1);
  });
});
