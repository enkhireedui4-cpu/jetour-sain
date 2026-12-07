import { z } from "zod";
import { AdminError } from "./admin-error";
import { readAdminBody } from "./admin-http";
import { workspaceKeySchema } from "./workspace-content";

const schema = z.object({ catalog: z.record(workspaceKeySchema, z.object({
  kind: z.enum(["model", "news", "showroom", "offer"]),
  title: z.object({ mn: z.string().optional(), en: z.string().optional() }),
  path: z.string(),
})) });

export async function readSainCatalog() {
  try {
    const response = await fetch("https://sainmotors.mn/workspace-content.json", {
      cache: "no-store", signal: AbortSignal.timeout(3500), redirect: "error",
    });
    if (!response.ok) throw new Error("Catalog unavailable");
    const bytes = await readAdminBody(response, 512 * 1024);
    return schema.parse(JSON.parse(bytes.toString("utf8"))).catalog;
  } catch {
    throw new AdminError(503, "Sain Motors-ийн засварлах бүртгэлийг сайтаас ачаалж чадсангүй.");
  }
}
