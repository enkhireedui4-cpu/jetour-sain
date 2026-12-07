import { NextResponse } from "next/server";
import { AdminError } from "./admin-error";
import { safeErrorCode } from "./request-security";

export function rejectCrossOrigin(request: Request) {
  const trusted = [process.env.NEXTAUTH_URL, process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : undefined]
    .filter((url): url is string => Boolean(url))
    .map((url) => URL.canParse(url) ? new URL(url).origin : "");
  if (trusted.length === 0) trusted.push(new URL(request.url).origin);
  if (!trusted.includes(request.headers.get("origin") ?? "null")) {
    throw new AdminError(403, "Үйлдлийг админ самбараас дахин оролдоно уу.");
  }
}

export async function readAdminBody(request: Request, maxBytes: number) {
  if (Number(request.headers.get("content-length")) > maxBytes) {
    throw new AdminError(413, "Файлын хэмжээ хэтэрсэн байна.");
  }
  if (!request.body) throw new AdminError(400, "Мэдээлэл оруулна уу.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new AdminError(413, "Файлын хэмжээ хэтэрсэн байна.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function readAdminJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new AdminError(415, "Хүсэлтийн формат буруу байна.");
  }
  const body = await readAdminBody(request, 512 * 1024);
  try {
    return JSON.parse(body.toString("utf8"));
  } catch {
    throw new AdminError(400, "Хүсэлтийн мэдээлэл буруу байна.");
  }
}

export function adminFailure(error: unknown) {
  if (error instanceof AdminError) {
    return NextResponse.json({ ok: false, error: error.message }, { status: error.status });
  }
  const code = safeErrorCode(error);
  if (["P2002", "P2025", "P2034"].includes(code)) {
    return NextResponse.json({ ok: false, error: "Давхардсан эсвэл өөрчлөгдсөн бүртгэл байна. Дэлгэцээ шинэчилнэ үү." }, { status: 409 });
  }
  console.error("[ADMIN]", code);
  return NextResponse.json({ ok: false, error: "Үйлдэл амжилтгүй боллоо. Дахин оролдоно уу." }, { status: 500 });
}
