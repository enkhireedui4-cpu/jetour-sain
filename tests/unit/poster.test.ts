import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Poster } from "@/components/jetour/poster";

describe("poster delivery", () => {
  it("offers mobile and desktop art direction through one image element", () => {
    const html = renderToStaticMarkup(createElement(Poster, { src: "/desktop.webp", srcMobile: "/mobile.webp", priority: true }));
    expect(html.match(/<img\b/g)).toHaveLength(1);
    expect(html).toContain("<picture>");
    expect(html).toContain('media="(max-width: 1023px)"');
    expect(html).toContain('loading="eager"');
    expect(html).toContain('fetchPriority="high"');
    expect(html).toContain('srcSet="/mobile.webp"');
  });

  it("stays lazy without requiring a mobile-specific image", () => {
    const html = renderToStaticMarkup(createElement(Poster, { src: "/wide.webp" }));
    expect(html.match(/<img\b/g)).toHaveLength(1);
    expect(html).not.toContain("<source");
    expect(html).toContain('loading="lazy"');
    expect(html).not.toContain('fetchPriority="high"');
  });
});
