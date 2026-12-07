import { z } from "zod";
import { AdminError } from "./admin-error";
import { readAdminBody } from "./admin-http";
import { workspaceEntrySchema, workspaceKeySchema, type WorkspaceSite } from "./workspace-content";

const schema = z.object({ catalog: z.record(workspaceKeySchema, z.object({
  kind: z.enum(["model", "news", "showroom", "offer", "hero"]),
  title: z.object({ mn: z.string().optional(), en: z.string().optional() }),
  path: z.string().startsWith("/").refine(path => !path.startsWith("//") && !path.includes("\\")),
  defaults: workspaceEntrySchema.optional().catch(undefined),
})) });

const catalogueSources = {
  chery: "https://chery.mn",
  sain: "https://sainmotors.mn",
};

export async function readWorkspaceCatalog(site: WorkspaceSite) {
  try {
    const response = await fetch(catalogueSources[site] + "/workspace-content.json", {
      cache: "no-store", signal: AbortSignal.timeout(3500), redirect: "error",
    });
    if (!response.ok) throw new Error("Catalog unavailable");
    const bytes = await readAdminBody(response, 2_000_000);
    return schema.parse(JSON.parse(bytes.toString("utf8"))).catalog;
  } catch {
    throw new AdminError(503, "Сайтын агуулгын жагсаалтыг ачаалж чадсангүй. Хуудсаа дахин ачаална уу.");
  }
}
