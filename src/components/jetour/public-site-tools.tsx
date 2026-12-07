"use client";

import { usePathname } from "next/navigation";
import { BackToTop } from "./back-to-top";
import { FloatingCTA } from "./floating-cta";
import { GoogleAnalytics } from "./google-analytics";
import { MetaPixel } from "./meta-pixel";
import { QuickLead } from "./quick-lead";

export function PublicSiteTools() {
  const path = usePathname();
  if (path === "/admin" || path.startsWith("/admin/") || path === "/workspace" || path.startsWith("/workspace/")) return null;
  return <><MetaPixel /><GoogleAnalytics /><FloatingCTA /><BackToTop /><QuickLead /></>;
}
