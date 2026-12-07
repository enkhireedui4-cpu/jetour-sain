import { db } from "@/lib/db";
import { safeErrorCode } from "@/lib/request-security";
import { readWorkspaceSnapshot, workspaceSiteSchema } from "@/lib/workspace-content";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ site: string }> }) {
  const site = workspaceSiteSchema.safeParse((await params).site);
  const headers = { "Cache-Control": "no-store" };
  if (!site.success) return Response.json({ error: "Site not found" }, { status: 404, headers });
  try {
    const { version, entries } = await readWorkspaceSnapshot(db, site.data);
    return Response.json({
      version, entries: Object.fromEntries(Object.entries(entries).filter(([, entry]) => entry.kind !== "hero")),
    }, { headers });
  } catch (error) {
    console.error("[WORKSPACE SNAPSHOT]", safeErrorCode(error));
    return Response.json({ error: "Published snapshot unavailable" }, { status: 503, headers });
  }
}
