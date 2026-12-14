export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://jetour.mn";

export function absoluteUrl(pathname: string): string {
  return `${SITE_URL}${pathname.startsWith("/") ? "" : "/"}${pathname}`;
}
