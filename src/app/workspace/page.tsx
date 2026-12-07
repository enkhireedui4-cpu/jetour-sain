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
import { readWorkspaceCatalog } from "@/lib/workspace-catalog";
import { WorkspaceLeadPanel } from "./workspace-lead";
import { WorkspaceLogout } from "./workspace-actions";
import { WorkspaceContentForm, WorkspaceReleaseControls } from "./content-form";
import { WorkspaceContentLibrary, type WorkspaceEditorRecord } from "./content-library";

const shortDate = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const publicSites: Record<WorkspaceSite, string> = { jetour: "https://jetour.mn", chery: "https://chery.mn", sain: "https://sainmotors.mn" };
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
    readWorkspaceCatalog(site).catch(() => null),
  ]);
  const byKey = new Map(records.map(row => [row.key, row]));
  const items = new Map<string, WorkspaceEditorRecord>();
  for (const key of new Set([...Object.keys(catalog ?? {}), ...byKey.keys()])) {
    const item = catalog?.[key];
    const row = byKey.get(key);
    const draft = savedEntry(row?.draftJson ?? null);
    const published = savedEntry(row?.publishedJson ?? null);
    const override = draft ?? published;
    const kind = item?.kind ?? override?.kind;
    if (!kind) continue;

    const bundled = Boolean(item && (site === "sain" || item.defaults || item.kind === "model" || item.kind === "showroom"));
    const defaults: WorkspaceEntry = {
      kind,
      ...(bundled && { title: item?.title }),
      ...item?.defaults,
    };
    const effective = {
      ...defaults, ...override,
      title: { ...defaults.title, ...override?.title },
      description: { ...defaults.description, ...override?.description },
    };
    if (kind === "hero" && override?.image && !override.mobileImage) effective.mobileImage = override.image;
    items.set(key, {
      key, kind, defaults, effective, bundled, revision: row?.revision ?? null, draft: Boolean(draft), published: Boolean(published),
      name: effective.title.mn ?? effective.title.en ?? item?.title.mn ?? item?.title.en ?? key,
      publicUrl: kind === "hero" ? publicSites.chery + "/mn"
        : item ? publicSites[site] + (item.path.startsWith("/mn/") ? item.path : "/mn" + item.path)
        : published && (kind === "news" || kind === "offer") ? publicSites[site] + "/mn/news" : undefined,
    });
  }

  const newKind = site === "chery" && (query.new === "news" || query.new === "offer" || query.new === "hero") ? query.new : undefined;
  const nextPosition = Math.min(99, 1 + Math.max(4, ...Array.from(items.values()).filter(item => item.kind === "hero").map(item => item.effective.position ?? 4)));
  const selected: WorkspaceEditorRecord | undefined = newKind ? {
    name: newKind === "hero" ? "Шинэ слайд" : newKind === "news" ? "Мэдээ нэмэх" : "Санал нэмэх", kind: newKind,
    defaults: { kind: newKind }, effective: { kind: newKind, ...(newKind === "hero" && { position: nextPosition }) },
    bundled: false, revision: null, draft: false, published: false,
  } : typeof query.key === "string" ? items.get(query.key) : undefined;
  const homeSlides = site === "chery" && (query.section === "hero" || selected?.kind === "hero");
  const baseLink = workspaceLink(site, "content");

  return <section className="staff-stack">
    {homeSlides && <div className="staff-row">
      <Link className="staff-button" href={baseLink}>Бусад агуулга</Link>
      {selected && <Link className="staff-button" href={baseLink + "&section=hero"}>Слайдын жагсаалт</Link>}
    </div>}
    {current && !homeSlides && <p className="staff-alert" role="status">
      {current.releaseId === active ? "Сүүлчийн нийтлэл сайтад гарсан." : "Сүүлчийн хувилбар сайтад хараахан гараагүй байна."}
    </p>}
    {!catalog && <p role="alert" className="staff-alert staff-error">Сайтын анхны агуулгын жагсаалтыг ачаалж чадсангүй. Хуудсаа дахин ачаална уу.</p>}
    {selected ? <>
      {!homeSlides && <div><Link className="staff-button" href={baseLink}>Агуулгын жагсаалт</Link></div>}
      <WorkspaceContentForm key={(selected.key ?? selected.kind) + selected.revision} site={site} record={selected} />
    </> : <WorkspaceContentLibrary key={String(homeSlides)} site={site} homeSlides={homeSlides} rows={Array.from(items.values())
      .filter(item => (item.kind === "hero") === homeSlides).map(item => ({
        key: item.key, name: item.name, kind: item.kind, draft: item.draft, published: item.published, image: item.effective.image,
        hidden: item.effective.hidden, position: item.effective.position,
      })).sort((a, b) => (homeSlides ? (a.position ?? 99) - (b.position ?? 99) : Number(b.draft) - Number(a.draft) || a.kind.localeCompare(b.kind)) ||
        a.name.localeCompare(b.name, "mn"))} />}
    {current && !homeSlides && <WorkspaceReleaseControls site={site} releaseId={current.releaseId}
      history={releases.map(release => ({ id: release.id, label: shortDate.format(release.createdAt) + " · " + release.actor }))} />}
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
