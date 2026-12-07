import Link from "next/link";
import { db } from "@/lib/db";
import { leadFilters, listLeads } from "@/lib/admin-leads";
import LeadsTable from "./leads-table";
import { requireAdminPage } from "@/lib/admin-guard";

const dates = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });

export default async function AdminLeadsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage("leads");
  const filters = leadFilters.parse(await searchParams);
  const archived = filters.view === "archive";
  const { rows, total, pageSize } = await listLeads(db, filters);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  function link(view: "active" | "archive", page = 1) {
    const params = new URLSearchParams({ view, page: String(page) });
    for (const key of ["model", "source", "branch", "status", "from", "to"] as const) {
      if (filters[key]) params.set(key, filters[key]!);
    }
    return "/admin/leads?" + params;
  }
  return (
    <section>
      <header className="workspace-heading">
        <div><h1>Борлуулалтын хүсэлт</h1><p className="workspace-muted">Jetour.mn</p></div>
        <span className="workspace-count">{total.toLocaleString("mn-MN")} хүсэлт</span>
      </header>
      <nav aria-label="Хүсэлтийн төлөв" className="workspace-tabs">
        <Link href={link("active")} aria-current={!archived ? "page" : undefined}>Идэвхтэй</Link>
        <Link href={link("archive")} aria-current={archived ? "page" : undefined}>Архив</Link>
      </nav>
      <form key={JSON.stringify(filters)} className="workspace-filters" method="get">
        <input type="hidden" name="view" value={filters.view} />
        <label>Загвар<input className="input" name="model" defaultValue={filters.model} placeholder="Нэр эсвэл ID" /></label>
        <label>Эх үүсвэр<input className="input" name="source" defaultValue={filters.source} /></label>
        <label>Салбар<input className="input" name="branch" defaultValue={filters.branch} /></label>
        <label>Төлөв<select className="input" name="status" defaultValue={filters.status ?? ""}>
          <option value="">Бүгд</option><option value="new">Шинэ</option>
          <option value="contacted">Холбогдсон</option><option value="closed">Хаагдсан</option>
        </select></label>
        <label>Эхлэх огноо<input className="input" type="date" name="from" defaultValue={filters.from} /></label>
        <label>Дуусах огноо<input className="input" type="date" name="to" defaultValue={filters.to} /></label>
        <button type="submit" className="workspace-button workspace-primary">Шүүх</button>
        <Link className="workspace-button" href={`/admin/leads?view=${filters.view}`}>Арилгах</Link>
      </form>
      <LeadsTable leads={rows.map(({ createdAt, ...row }) => ({ ...row, createdAtLabel: dates.format(createdAt) }))} archived={archived} />
      {(pages > 1 || filters.page > 1) && (
        <nav className="workspace-pagination" aria-label="Хүсэлтийн хуудас">
          {filters.page > 1 && <Link className="workspace-button" href={link(filters.view, Math.min(pages, filters.page - 1))}>Өмнөх</Link>}
          <span>Хуудас {filters.page} / {pages}</span>
          {filters.page < pages && <Link className="workspace-button" href={link(filters.view, filters.page + 1)}>Дараах</Link>}
        </nav>
      )}
    </section>
  );
}
