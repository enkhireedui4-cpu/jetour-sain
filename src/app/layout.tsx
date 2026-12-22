import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { PublicSiteTools } from "@/components/jetour/public-site-tools";
import { SITE_URL } from "@/lib/site";
import { dealerGraph } from "@/lib/schema";
import { JsonLd } from "@/components/jetour/json-ld";

const inter = localFont({
  src: "../../public/fonts/inter-variable.woff2",
  variable: "--font-inter",
  weight: "400 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "JETOUR — Албан ёсны дистрибьютор SAIN MOTORS",
    template: "%s | JETOUR",
  },
  description:
    "JETOUR — Монгол дахь албан ёсны дистрибьютор Сайн Моторс ХХК. X70 Plus, X1, X50, T1, T2 загварууд. Шоурум Чингэлтэй дүүрэгт, сервис төв Хан-Уул дүүрэгт. Тест драйв, борлуулалт, баталгаат засвар. Утас: 7010-8855",
  keywords: [
    "JETOUR Mongolia",
    "JETOUR",
    "Jetour Монгол",
    "Сайн Моторс",
    "Sain Motors",
    "Jetour X70 Plus",
    "Jetour X1",
    "Jetour X50",
    "Jetour T1",
    "SUV Монгол",
    "автомашин Улаанбаатар",
    "машин зээл",
    "тест драйв",
    "JETOUR шоурум",
    "JETOUR сервис төв",
    "JETOUR засвар",
    "JETOUR сэлбэг",
  ],
  authors: [{ name: "Sain Motors" }],
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  openGraph: {
    title: "JETOUR — Албан ёсны дистрибьютор SAIN MOTORS",
    description:
      "JETOUR Travel+ загварууд — Монголд албан ёсоор. Тест драйв, борлуулалт, үйлчилгээ.",
    siteName: "JETOUR",
    type: "website",
    locale: "mn_MN",
    url: "/",
    images: [
      {
        url: "/models-hero/x70-plus.jpg",
        width: 1772,
        height: 1772,
        alt: "JETOUR X70 Plus — SAIN MOTORS",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JETOUR — SAIN MOTORS",
    description: "JETOUR Travel+ загварууд — Монголд албан ёсоор.",
    images: ["/models-hero/x70-plus.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mn" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href="https://www.google.com" />
        <link rel="dns-prefetch" href="https://maps.google.com" />
        <link rel="dns-prefetch" href="https://connect.facebook.net" />
      </head>
      <body
        className={`${inter.variable} antialiased bg-white text-[#17181B]`}
      >
        <JsonLd data={dealerGraph()} />
        <a href="#main-content" className="skip-link">
          Үндсэн агуулга руу шилжих
        </a>
        {children}
        <PublicSiteTools />
        <Toaster />
      </body>
    </html>
  );
}
