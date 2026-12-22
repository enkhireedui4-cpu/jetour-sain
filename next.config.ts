import type { NextConfig } from "next";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import sharp from "sharp";

function listPublicFiles() {
    const files = readdirSync("public", { recursive: true, encoding: "utf8" })
        .map((file) => `/${file.replaceAll("\\", "/")}`)
        .filter((file) => /\.\w+$/.test(file) && !file.includes("/spin/"));
    return Promise.all(files.map((file) => /\.(?:avif|gif|jpe?g|png|webp)$/i.test(file)
        ? sharp(`public${file}`).metadata().then(({ width, height }) => [file, width, height], () => [file])
        : [file]));
}

const nextConfig: NextConfig = {
    ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
    outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
    typescript: {
        ignoreBuildErrors: false,
    },
    reactStrictMode: false,
    poweredByHeader: false,
    devIndicators: false,
    images: {
        formats: ["image/avif", "image/webp"],
        deviceSizes: [360, 420, 640, 768, 1024, 1280, 1600, 1920],
        imageSizes: [64, 96, 128, 256, 384],
        minimumCacheTTL: 31 * 24 * 60 * 60,
    },
    async redirects() {
        return [
            { source: "/test-drive", destination: "/info-request", permanent: true },
            { source: "/admin/login", destination: "/workspace/login", permanent: false,
                has: [{ type: "host", value: "admin.sainmotors.mn" }] },
            { source: "/", destination: "/workspace", permanent: false,
                has: [{ type: "host", value: "admin.sainmotors.mn" }] },
        ];
    },
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    { key: "X-Frame-Options", value: "SAMEORIGIN" },
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                    {
                        key: "Strict-Transport-Security",
                        value: "max-age=31536000",
                    },
                    {
                        key: "Permissions-Policy",
                        value: "camera=(), microphone=(), geolocation=()",
                    },
                    {
                        key: "Content-Security-Policy",
                        value: [
                            "default-src 'self'",
                            "script-src 'self' 'unsafe-inline' https://connect.facebook.net https://www.googletagmanager.com",
                            "style-src 'self' 'unsafe-inline'",
                            "img-src 'self' data: blob: https://www.facebook.com https://www.google-analytics.com https://www.googletagmanager.com https://chery.mn https://www.chery.mn https://sainmotors.mn https://www.sainmotors.mn",
                            "media-src 'self' https://chery.mn https://www.chery.mn https://sainmotors.mn https://www.sainmotors.mn https://*.public.blob.vercel-storage.com",
                            "font-src 'self' data:",
                            "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://connect.facebook.net https://www.facebook.com",
                            "frame-src https://www.google.com https://www.facebook.com",
                            "frame-ancestors 'self'",
                            "base-uri 'self'",
                            "form-action 'self' https://www.facebook.com/tr/",
                            "object-src 'none'",
                        ].join("; "),
                    },
                ],
            },
            {
                source: "/models/:model/:kind(spin|video|interior)/:path*",
                headers: [{ key: "Cache-Control", value: "public, max-age=3600" }],
            },
            {
                source: "/models/:model/spin/mobile-v1/:path*",
                headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
            {
                source: "/:path*",
                has: [{ type: "host", value: "admin.sainmotors.mn" }],
                headers: [
                    { key: "X-Robots-Tag", value: "noindex, nofollow" },
                    { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://jetour.mn https://chery.mn https://www.chery.mn https://sainmotors.mn https://www.sainmotors.mn; media-src 'self' https://chery.mn https://www.chery.mn https://sainmotors.mn https://www.sainmotors.mn https://*.public.blob.vercel-storage.com; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
                ],
            },
        ];
    },
};

export default async function config(): Promise<NextConfig> {
    return { ...nextConfig, env: { PUBLIC_FILES: JSON.stringify(await listPublicFiles()) } };
}
