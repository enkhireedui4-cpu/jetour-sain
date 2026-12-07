import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { grantsFor, hasWorkspaceAccess, siteLabels, workspaceSite, type WorkspaceSite } from "@/lib/workspace-access";
import { getWorkspaceSession } from "@/lib/workspace-session";
import { workspaceLeadFilters, workspaceLeads, type LeadFilters } from "@/lib/workspace-leads";
import { workspaceEntrySchema, type WorkspaceEntry } from "@/lib/workspace-content";
import { AdminError } from "@/lib/admin-error";
import { readSainCatalog } from "@/lib/workspace-catalog";
import { WorkspaceLeadPanel } from "./workspace-lead";
import { WorkspaceLogout } from "./workspace-actions";
import StaffForm from "./staff-form";
import { WorkspaceContentForm, WorkspaceReleaseControls } from "./content-form";

const shortDate = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const publicSites = { chery: "https://chery.mn", sain: "https://sainmotors.mn" };
const bundledKeys = {
  chery: "tiggo-2, tiggo-4, tiggo-7, tiggo-8, main",
  sain: "rely-r8, dolgoon-nuur, financing",
};
type Member = NonNullable<Awaited<ReturnType<typeof getWorkspaceSession>>>;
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
    <div className="staff-row">
      {(["active", "archive"] as const).map((view) => <Link key={view} className="staff-button"
        aria-current={view === filters.view ? "page" : undefined}
        href={workspaceLink(site, "leads", { ...filters, view, offset: 0 })}>{view === "active" ? "Идэвхтэй" : "Архив"}</Link>)}
    </div>
    <form className="staff-form staff-panel" action="/workspace" method="get" key={JSON.stringify(filters)}>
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
      <p className="staff-panel staff-muted">Энэ хуудсанд тохирох хүсэлт алга.</p>}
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

async function Content({ site, member, query }: { site: WorkspaceSite; member: Member; query: Query }) {
  if (site === "jetour") return <div className="staff-panel staff-stack">
    <p>Jetour-ийн загвар, үнэ, галерей, мэдээ болон саналыг одоогийн засварлах дэлгэцээр удирдана.</p>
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
  const canPublish = hasWorkspaceAccess(member.grants, site, "publish");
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
    <WorkspaceContentForm key={selected ? selected.key + selected.revision : "new"} site={site} canPublish={canPublish}
      catalog={Object.entries(catalog).map(([key, entry]) => ({ key, kind: entry.kind, name: entry.title.mn ?? entry.title.en ?? key }))}
      record={selected && entry ? { key: selected.key, revision: selected.revision, entry, hasDraft: Boolean(selected.draftJson) } : undefined} />
    {canPublish && current && <WorkspaceReleaseControls site={site} releaseId={current.releaseId}
      history={releases.map((release) => ({ id: release.id, label: shortDate.format(release.createdAt) + " · " + release.actor }))} />}
  </section>;
}

async function Staff({ owner }: { owner: Member }) {
  const staff = await db.workspaceMember.findMany({ where: { email: { not: owner.email } }, orderBy: { email: "asc" }, take: 300 });
  return <section className="staff-stack"><StaffForm />
    {staff.map((member) => <StaffForm key={member.email} record={{
      email: member.email, enabled: member.enabled, grants: grantsFor(JSON.parse(member.grantsJson)),
    }} />)}
  </section>;
}

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<Query> }) {
  const member = await getWorkspaceSession();
  if (!member) redirect("/workspace/login");
  const query = await searchParams;
  const sites = workspaceSite.options.filter((site) => Boolean(member.grants[site]));
  const site = sites.find((choice) => choice === query.site) ?? sites[0];
  const canEdit = hasWorkspaceAccess(member.grants, site, "edit");
  const canReadLeads = hasWorkspaceAccess(member.grants, site, "leads");
  const tab = query.tab === "staff" && member.isOwner ? "staff" : query.tab === "content" && canEdit
    ? "content" : canReadLeads ? "leads" : "content";
  return <div className="staff-space">
    <header className="staff-header"><div><strong>SAIN MOTORS</strong><p className="staff-muted">Ажлын самбар</p></div>
      <div className="staff-row"><span className="staff-muted">{member.email}</span><WorkspaceLogout /></div>
    </header>
    <main className="staff-main" id="main-content">
      <nav className="staff-tabs" aria-label="Сайт сонгох">
        {sites.map((choice) => <Link key={choice} className="staff-button" aria-current={choice === site && tab !== "staff" ? "page" : undefined}
          href={workspaceLink(choice, tab === "content" ? "content" : "leads")}>{siteLabels[choice]}</Link>)}
        {member.isOwner && <Link className="staff-button" aria-current={tab === "staff" ? "page" : undefined} href={workspaceLink(site, "staff")}>Ажилтны эрх</Link>}
      </nav>
      <div className="staff-heading"><h1>{tab === "staff" ? "Ажилтны эрх" : siteLabels[site]}</h1></div>
      {tab !== "staff" && <nav className="staff-tabs" aria-label="Үйлдэл сонгох">
        {canReadLeads && <Link className="staff-button" aria-current={tab === "leads" ? "page" : undefined} href={workspaceLink(site, "leads")}>Хүсэлт</Link>}
        {canEdit && <Link className="staff-button" aria-current={tab === "content" ? "page" : undefined} href={workspaceLink(site, "content")}>Агуулга</Link>}
      </nav>}
      {tab === "staff" ? <Staff owner={member} /> : tab === "content" && canEdit ? <Content site={site} member={member} query={query} /> :
        canReadLeads ? <Leads site={site} query={query} /> : null}
    </main>
  </div>;
}
