import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";

type Size = { width: number; height: number };

const cache = new Map<string, Size | null>();

export async function localImageSize(publicPath: string): Promise<Size | null> {
  if (cache.has(publicPath)) return cache.get(publicPath) ?? null;

  let size: Size | null = null;
  try {
    if (publicPath.startsWith("/") && !publicPath.includes("..")) {
      const abs = path.join(process.cwd(), "public", publicPath);
      const buf = await fs.readFile(abs);
      const meta = await sharp(buf).metadata();
      if (meta.width && meta.height) {
        size = { width: meta.width, height: meta.height };
      }
    }
  } catch {
    size = null;
  }

  cache.set(publicPath, size);
  return size;
}
