import { db } from "@/lib/db";
import { safeErrorCode } from "@/lib/request-security";
import { readWorkspaceSnapshot } from "@/lib/workspace-content";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const { version, entries } = await readWorkspaceSnapshot(db, "chery");
    return Response.json({
      version, entries: Object.fromEntries(Object.entries(entries).filter(([, entry]) => entry.kind === "hero")),
    }, { headers });
  } catch (error) {
    console.error("[WORKSPACE HERO]", safeErrorCode(error));
    return Response.json({ error: "Published slides unavailable" }, { status: 503, headers });
  }
}
