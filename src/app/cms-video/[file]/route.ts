import { db } from "@/lib/db";
import { cheryHeroVideoSite, workspaceHeroVideoId } from "@/lib/workspace-hero";
import { workspaceVideoRange } from "@/lib/workspace-mp4";
import { getWorkspaceSession } from "@/lib/workspace-session";

const notFound = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = workspaceHeroVideoId("/cms-video/" + (await params).file);
  if (!id) return notFound();
  const clip = await db.adminImage.findUnique({ where: { id, site: cheryHeroVideoSite }, select: { publishedAt: true, bytes: true } });
  if (!clip || (!clip.publishedAt && !await getWorkspaceSession())) return notFound();
  const headers = {
    "Content-Type": "video/mp4",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Cache-Control": clip.publishedAt ? "public, max-age=31536000, immutable" : "private, no-store",
  };
  const size = clip.bytes.length;
  const header = request.headers.get("range");
  if (header) {
    const range = workspaceVideoRange(header, size);
    if (!range) return new Response(null, { status: 416, headers: { ...headers, "Content-Range": "bytes */" + size } });
    const [start, end] = range;
    return new Response(new Uint8Array(clip.bytes.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Length": String(end - start + 1), "Content-Range": "bytes " + start + "-" + end + "/" + size },
    });
  }
  return new Response(new Uint8Array(clip.bytes), { headers: { ...headers, "Content-Length": String(size) } });
}
