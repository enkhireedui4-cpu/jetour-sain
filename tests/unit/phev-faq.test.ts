import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PhevFaq } from "@/app/models/[id]/phev-faq";
import { shapeCarModel } from "@/lib/cms";
import { carModels } from "../../db/content.json";

function renderFaq(id: string) {
  const row = carModels.find((model) => model.id === id);
  if (!row) throw new Error(`Missing catalogue fixture for ${id}`);
  return renderToStaticMarkup(createElement(PhevFaq, { model: shapeCarModel(row) }));
}

describe("plug-in hybrid model FAQ", () => {
  it("renders the G700 FAQ with its electric-only range", () => {
    const html = renderFaq("g700");

    expect(html).toContain("JETOUR G700 загварын түгээмэл асуултууд");
    expect(html).toContain("100–150 км");
    expect(html).not.toContain("1,300–1,400 км");
  });

  it.each([
    ["t1-phev", "CCS2"],
    ["t2-phev", "173 км"],
  ])("renders the existing verified specification for %s", (id, specification) => {
    expect(renderFaq(id)).toContain(specification);
  });

  it("keeps the plug-in hybrid FAQ off the petrol T2", () => {
    expect(renderFaq("t2")).toBe("");
  });
});
