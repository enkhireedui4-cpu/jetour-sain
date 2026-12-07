import { requireAdminSession } from "@/lib/admin-guard";
import { adminFailure, rejectCrossOrigin } from "@/lib/admin-http";
import { storeAdminImage } from "@/lib/store-admin-image";

export async function POST(request: Request) {
  const { error, session } = await requireAdminSession();
  if (error) return error;
  try {
    rejectCrossOrigin(request);
    const url = await storeAdminImage(request, session.user?.name ?? "admin");
    return Response.json({ ok: true, url }, { status: 201 });
  } catch (failure) {
    return adminFailure(failure);
  }
}
