import sharp from "sharp";
import { expect, test } from "vitest";

import { convertAdminImage, MAX_IMAGE_UPLOAD_BYTES, referencedAdminImages } from "@/lib/admin-image";

test("normalizes decoded JPEGs to bounded WebP", async () => {
  const jpeg = await sharp({
    create: { width: 2800, height: 12, channels: 3, background: "#204060" },
  }).jpeg().toBuffer();
  const image = await convertAdminImage(jpeg);
  const metadata = await sharp(image).metadata();
  expect(metadata).toMatchObject({ format: "webp", width: 2400 });
});

test("rejects SVG even when passed as raw image bytes", async () => {
  const svg = Buffer.from('<svg width="10" height="10" xmlns="http://www.w3.org/2000/svg"/>');
  await expect(convertAdminImage(svg)).rejects.toThrow();
});

test("rejects an input above the request limit", async () => {
  await expect(convertAdminImage(Buffer.alloc(MAX_IMAGE_UPLOAD_BYTES + 1))).rejects.toThrow();
});

test("includes reusable assets inside serialized gallery data", () => {
  const id = "79fb7fd0-b400-4432-8d81-485f2603ec8c";
  const path = "/cms-media/" + id;
  expect(referencedAdminImages({ heroImage: path, detailsJson: JSON.stringify({ gallery: [path, "/old.webp"] }) }))
    .toEqual([id]);
});
