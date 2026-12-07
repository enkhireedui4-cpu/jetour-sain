import { requireAdminPage } from "@/lib/admin-guard";
import Link from "next/link";
import { db } from "@/lib/db";

const kindLabel = { models: "Загвар", news: "Мэдээ", offers: "Санал" } as Record<string, string>;
const date = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });

export default async function DraftsPage() {
  await requireAdminPage();
  const drafts = await db.adminDraft.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <section>
      <header className="workspace-heading">
        <div><h1>Нооргууд</h1><p className="workspace-muted">Нийтлэхээр бэлтгэсэн агуулга</p></div>
        <span className="workspace-count">{drafts.length}</span>
      </header>
      <div className="workspace-panel">
        {drafts.length === 0 ? <p className="workspace-muted">Хадгалсан ноорог байхгүй.</p> :
          <ul className="workspace-history">
            {drafts.map((draft) => {
              const { title, name } = JSON.parse(draft.payloadJson) as { title?: string; name?: string };
              return <li key={draft.kind + "/" + draft.recordId}>
                <div>
                  <strong>{title || name || draft.recordId}</strong>
                  <p className="workspace-muted">{kindLabel[draft.kind]} · {date.format(draft.updatedAt)} · {draft.actor}</p>
                </div>
                <Link className="workspace-button" href={`/admin/review/${draft.kind}/${draft.recordId}`}>Шалгах</Link>
              </li>;
            })}
          </ul>}
      </div>
    </section>
  );
}
