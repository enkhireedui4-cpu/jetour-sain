import { afterEach, describe, expect, it, vi } from "vitest";
import { submitLead } from "@/lib/submit-lead";

const reply = (body: string, status = 200) => vi.fn().mockResolvedValue(new Response(body, { status }));

afterEach(() => vi.unstubAllGlobals());

describe("submitLead", () => {
  it("returns whether the server already had the request", async () => {
    vi.stubGlobal("fetch", reply(JSON.stringify({ ok: true, saved: true, duplicate: true })));
    await expect(submitLead({ name: "Тест" })).resolves.toEqual({ duplicate: true });
  });

  it("explains a lost connection in Mongolian", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(submitLead({})).rejects.toThrow("Интернэт холболт тасарлаа");
  });

  it("passes on the server's own message", async () => {
    vi.stubGlobal("fetch", reply(JSON.stringify({ ok: false, error: "Утас буруу" }), 400));
    await expect(submitLead({})).rejects.toThrow("Утас буруу");
  });

  it("never reports success without a saved request", async () => {
    vi.stubGlobal("fetch", reply(JSON.stringify({ ok: true, saved: false })));
    await expect(submitLead({})).rejects.toThrow("Хүсэлт илгээхэд алдаа");
    vi.stubGlobal("fetch", reply("<html>502</html>", 502));
    await expect(submitLead({})).rejects.toThrow("Хүсэлт илгээхэд алдаа");
  });
});
