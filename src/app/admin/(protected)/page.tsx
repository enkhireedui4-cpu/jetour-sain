import Link from "next/link";
import { db } from "@/lib/db";
import { Car, Newspaper, Tag, MessageSquare, FileClock } from "lucide-react";
import { canAdmin, requireAdminPage } from "@/lib/admin-guard";

export default async function AdminDashboardPage() {
  await requireAdminPage();
  const showLeads = await canAdmin("leads");
  const [models, news, offers, newLeads, drafts] = await Promise.all([
    db.carModel.count(),
    db.newsArticle.count(),
    db.promotion.count(),
    showLeads ? db.lead.count({ where: { status: "new", archivedAt: null } }) : Promise.resolve(null),
    db.adminDraft.count(),
  ]);

  const cards = [
    { label: "Загвар", value: models, href: "/admin/models", icon: Car },
    { label: "Мэдээ", value: news, href: "/admin/news", icon: Newspaper },
    { label: "Тусгай санал", value: offers, href: "/admin/offers", icon: Tag },
    ...(showLeads ? [{ label: "Шинэ хүсэлт", value: newLeads, href: "/admin/leads?status=new", icon: MessageSquare }] : []),
    { label: "Ноорог", value: drafts, href: "/admin/drafts", icon: FileClock },
  ];

  return (
    <div>
      <header className="workspace-heading"><div><h1>Хянах самбар</h1><p className="workspace-muted">Jetour.mn</p></div></header>
      <div className="workspace-metrics">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.href}
              href={c.href}
              className="workspace-metric"
            >
              <Icon size={19} />
              <strong>{c.value}</strong>
              <span>{c.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
