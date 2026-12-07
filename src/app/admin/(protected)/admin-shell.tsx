"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { LayoutDashboard, Car, Newspaper, Tag, MessageSquare, LogOut, FileClock } from "lucide-react";

const NAV = [
  { href: "/admin", label: "Хянах самбар", icon: LayoutDashboard },
  { href: "/admin/models", label: "Загвар ба үнэ", icon: Car },
  { href: "/admin/news", label: "Мэдээ", icon: Newspaper },
  { href: "/admin/offers", label: "Тусгай санал", icon: Tag },
  { href: "/admin/drafts", label: "Ноорог", icon: FileClock },
  { href: "/admin/leads", label: "Хүсэлт", icon: MessageSquare },
];

export default function AdminShell({ children, username, workspace, showLeads }: {
  children: React.ReactNode; username: string; workspace: boolean; showLeads: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="admin-workspace">
      <aside className="workspace-rail">
        <Link href={workspace ? "/workspace?site=jetour&tab=content" : "/admin"} className="workspace-brand">
          <span className="workspace-brand-mark">S</span>
          <span><strong>Sain Motors</strong><small>Jetour.mn · Админ</small></span>
        </Link>
        <nav className="workspace-navigation" aria-label="Админ цэс">
          {NAV.filter((item) => showLeads && !workspace || item.href !== "/admin/leads").map((item) => {
            const active = pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href + "/")) ||
              (item.href === "/admin/drafts" && pathname.startsWith("/admin/review/"));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="workspace-account">
          <span title={username}>{username}</span>
          {workspace ? <Link className="workspace-button" href="/workspace?site=jetour&tab=content">Нэгдсэн самбар</Link> : <button
            onClick={() => signOut({ callbackUrl: "/admin/login" })}
            className="workspace-button"
          >
            <LogOut className="w-4 h-4" />
            Гарах
          </button>}
        </div>
      </aside>
      <main className="workspace-main" id="main-content">{children}</main>
    </div>
  );
}
