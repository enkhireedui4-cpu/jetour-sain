import { ArrowUpRight, ChevronRight, FileText, Globe, Inbox } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { siteLabels, workspaceSite, type WorkspaceSite } from "@/lib/workspace-access";
import { getWorkspaceSession } from "@/lib/workspace-session";
import { workspaceLeadFilters, workspaceLeads, type LeadFilters } from "@/lib/workspace-leads";
import { workspaceEntrySchema, type WorkspaceEntry } from "@/lib/workspace-content";
import { AdminError } from "@/lib/admin-error";
import { readSainCatalog } from "@/lib/workspace-catalog";
import { WorkspaceLeadPanel } from "./workspace-lead";
import { WorkspaceLogout } from "./workspace-actions";
import { WorkspaceContentForm, WorkspaceReleaseControls } from "./content-form";

const shortDate = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const publicSites: Record<WorkspaceSite, string> = { jetour: "https://jetour.mn", chery: "https://chery.mn", sain: "https://sainmotors.mn" };
const bundledKeys = {
  chery: "tiggo-2, tiggo-4, tiggo-7, tiggo-8, main",
  sain: "rely-r8, dolgoon-nuur, financing",
};
type Query = Record<string, string | string[] | undefined>;

function workspaceLink(site: WorkspaceSite, tab: string, filters: Partial<LeadFilters> = {}) {
  const query = new URLSearchParams({ site, tab });
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== "") query.set(key, String(value));
  return "/workspace?" + query.toString();
}

async function Leads({ site, query }: { site: WorkspaceSite; query: Query }) {
  const filters = workspaceLeadFilters.parse(query);
  let result: Awaited<ReturnType<typeof workspaceLeads>>;
  try { result = await workspaceLeads(site, filters); } catch (error) {
    return <p role="alert" className="staff-alert staff-error">{error instanceof AdminError ? error.message : "Хүсэлт ачаалж чадсангүй."}</p>;
  }
  return <section className="staff-stack">
    <nav className="staff-view-tabs" aria-label="Хүсэлтийн бүлэг">
      {(["active", "archive"] as const).map((view) => <Link key={view} className="staff-button"
        aria-current={view === filters.view ? "page" : undefined}
        href={workspaceLink(site, "leads", { ...filters, view, offset: 0 })}>{view === "active" ? "Идэвхтэй" : "Архив"}</Link>)}
    </nav>
    <form className="staff-form staff-panel staff-filters" action="/workspace" method="get" key={JSON.stringify(filters)}>
      <input type="hidden" name="site" value={site} /><input type="hidden" name="tab" value="leads" />
      <input type="hidden" name="view" value={filters.view} />
      <div className="staff-grid">
        <label>Загвар<input name="model" defaultValue={filters.model} /></label>
        <label>Салбар<input name="branch" defaultValue={filters.branch} /></label>
        <label>Эхлэх огноо<input name="from" type="date" defaultValue={filters.from} /></label>
        <label>Дуусах огноо<input name="to" type="date" defaultValue={filters.to} /></label>
      </div>
      <div className="staff-row">
        <button className="staff-button staff-primary" type="submit">Шүүх</button>
        <Link className="staff-button" href={workspaceLink(site, "leads", { view: filters.view })}>Арилгах</Link>
      </div>
    </form>
    {result.rows.length ? result.rows.map((lead) => <WorkspaceLeadPanel key={lead.id} site={site} lead={lead}
      date={shortDate.format(new Date(lead.createdAt))} archived={filters.view === "archive"} />) :
      <p className="staff-panel staff-muted">{filters.model || filters.branch || filters.from || filters.to
        ? "Сонгосон шүүлтүүрт тохирох хүсэлт алга."
        : filters.view === "archive" ? "Архивласан хүсэлт алга." : "Энэ хуудсанд идэвхтэй хүсэлт алга."}</p>}
    <div className="staff-row">
      {filters.offset > 0 && <Link className="staff-button" href={workspaceLink(site, "leads", { ...filters, offset: Math.max(0, filters.offset - (site === "jetour" ? 40 : 24)) })}>Өмнөх</Link>}
      {result.next !== null && <Link className="staff-button" href={workspaceLink(site, "leads", { ...filters, offset: result.next })}>Дараах</Link>}
    </div>
  </section>;
}

async function liveVersion(site: Exclude<WorkspaceSite, "jetour">) {
  try {
    const response = await fetch(publicSites[site] + "/workspace-version.json", { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (!response.ok) return null;
    const value = await response.json();
    return typeof value.version === "string" ? value.version : null;
  } catch { return null; }
}

function savedEntry(value: string | null): WorkspaceEntry | null {
  try {
    const result = workspaceEntrySchema.safeParse(JSON.parse(value || "null"));
    return result.success ? result.data : null;
  } catch { return null; }
}

async function Content({ site, query }: { site: WorkspaceSite; query: Query }) {
  if (site === "jetour") return <div className="staff-panel staff-stack">
    <h2>Jetour-ийн агуулга засах</h2>
    <div className="staff-row">
      <Link className="staff-button staff-primary" href="/admin/models">Загвар ба үнэ</Link>
      <Link className="staff-button" href="/admin/news">Мэдээ</Link>
      <Link className="staff-button" href="/admin/offers">Санал</Link>
      <Link className="staff-button" href="/admin/drafts">Ноорог</Link>
    </div>
  </div>;
  const [records, releases, current, active, catalog] = await Promise.all([
    db.workspaceContent.findMany({ where: { site }, select: { key: true, revision: true, draftJson: true, publishedJson: true }, orderBy: { key: "asc" }, take: 500 }),
    db.workspaceRelease.findMany({ where: { site }, select: { id: true, actor: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.workspaceSite.findUnique({ where: { site } }),
    liveVersion(site),
    site === "sain" ? readSainCatalog().catch(() => ({} as Awaited<ReturnType<typeof readSainCatalog>>)) : Promise.resolve({} as Awaited<ReturnType<typeof readSainCatalog>>),
  ]);
  const selected = typeof query.key === "string" && records.find((row) => row.key === query.key);
  const entry = selected ? savedEntry(selected.draftJson || selected.publishedJson) : null;
  return <section className="staff-stack">
    <div className="staff-panel staff-stack">
      <div className="staff-row staff-row-between">
        <h2>Агуулгын бүртгэл</h2>
        <Link className="staff-button" href={workspaceLink(site, "content")}>Шинэ ноорог</Link>
      </div>
      <p className="staff-muted">Үндсэн бүртгэлд ашиглах ID. {bundledKeys[site]}</p>
      {current && <p className="staff-muted">
        {current.releaseId === active ? "Сүүлчийн нийтлэл сайтад гарсан." : "Сүүлчийн нийтлэлийг сайт дээр баталгаажуулаагүй байна."}
      </p>}
      <div className="staff-row">{records.map((row) => <Link key={row.key} className="staff-button"
        href={workspaceLink(site, "content") + "&key=" + encodeURIComponent(row.key)} aria-current={query.key === row.key ? "page" : undefined}>
        {row.key}{row.draftJson ? " · Ноорог" : ""}
      </Link>)}</div>
    </div>
    <WorkspaceContentForm key={selected ? selected.key + selected.revision : "new"} site={site}
      catalog={Object.entries(catalog).map(([key, entry]) => ({ key, kind: entry.kind, name: entry.title.mn ?? entry.title.en ?? key }))}
      record={selected && entry ? { key: selected.key, revision: selected.revision, entry, hasDraft: Boolean(selected.draftJson) } : undefined} />
    {current && <WorkspaceReleaseControls site={site} releaseId={current.releaseId}
      history={releases.map((release) => ({ id: release.id, label: shortDate.format(release.createdAt) + " · " + release.actor }))} />}
  </section>;
}

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<Query> }) {
  if (!await getWorkspaceSession()) redirect("/workspace/login");
  const query = await searchParams;
  const selectedSite = workspaceSite.safeParse(query.site);
  const site = selectedSite.success ? selectedSite.data : "jetour";
  const tab = query.tab === "content" ? "content" : "leads";

  return (
    <div className="staff-space">
      <header className="staff-header">
        <div className="staff-header-inner">
          <div className="staff-identity">
            <Image className="staff-brand" src="/logos/sain-motors-black.png" alt="Sain Motors" width={760} height={199} />
            <span>Админ самбар</span>
          </div>
          <WorkspaceLogout />
        </div>
      </header>
      <div className="staff-workbench">
        <nav className="staff-sites" aria-label="Сайт сонгох">
          <p className="staff-sites-heading">Вэбсайтууд</p>
          {workspaceSite.options.map((choice) => (
            <Link key={choice} className="staff-site" aria-current={choice === site ? "page" : undefined}
              href={workspaceLink(choice, tab)}>
              <Globe size={17} aria-hidden="true" />
              {siteLabels[choice]}
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <main id="main-content" className="staff-main">
          <div className="staff-heading">
            <h1>{tab === "content" ? "Сайтын агуулга" : "Борлуулалтын хүсэлт"}</h1>
            <a className="staff-public-link" href={publicSites[site]} target="_blank" rel="noreferrer">
              {new URL(publicSites[site]).hostname}
              <ArrowUpRight size={15} aria-hidden="true" />
              <span className="sr-only"> (шинэ цонхонд)</span>
            </a>
          </div>
          <nav className="staff-tabs" aria-label="Самбарын хэсэг">
            <Link className="staff-tab" aria-current={tab === "leads" ? "page" : undefined} href={workspaceLink(site, "leads")}>
              <Inbox size={18} aria-hidden="true" /> Хүсэлт
            </Link>
            <Link className="staff-tab" aria-current={tab === "content" ? "page" : undefined} href={workspaceLink(site, "content")}>
              <FileText size={18} aria-hidden="true" /> Агуулга
            </Link>
          </nav>
          {tab === "content" ? <Content site={site} query={query} /> : <Leads site={site} query={query} />}
        </main>
      </div>
    </div>
  );
}
