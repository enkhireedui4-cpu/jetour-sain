import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../admin/(protected)/admin.css";
import "./workspace.css";

export const metadata: Metadata = {
  title: "Sain Motors ажлын самбар",
  robots: { index: false, follow: false },
};

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return children;
}
