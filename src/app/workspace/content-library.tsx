"use client";

import { ChevronRight, Image as ImageIcon, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { WorkspaceEntry, WorkspaceSite } from "@/lib/workspace-content";
import { workspaceHeroVideoId, workspaceHeroVideoPath } from "@/lib/workspace-hero";

export const workspaceKinds = { model: "Загвар", news: "Мэдээ", showroom: "Шоурум", offer: "Санал", hero: "Нүүрний слайд" } as const;
const assetOrigins = { chery: "https://chery.mn", sain: "https://sainmotors.mn" };

export type WorkspaceEditorRecord = {
  key?: string;
  name: string;
  kind: WorkspaceEntry["kind"];
  revision: string | null;
  draft: boolean;
  published: boolean;
  bundled: boolean;
  publicUrl?: string;
  defaults: WorkspaceEntry;
  effective: WorkspaceEntry;
};

export function workspaceAssetUrl(site: WorkspaceSite, path: string | null | undefined) {
  if (!path) return undefined;
  const videoId = workspaceHeroVideoId(path);
  if (videoId) return workspaceHeroVideoPath(videoId);
  if (/^(?:https:\/\/jetour\.mn)?\/cms-media\/[a-f\d-]+$/i.test(path)) return path.replace(/^https:\/\/jetour\.mn/, "");
  if (path.startsWith("/") && !path.startsWith("//") && !path.includes("\\")) return assetOrigins[site] + path;
  if (!URL.canParse(path)) return undefined;
  const url = new URL(path);
  return url.protocol === "https:" && /^[a-z\d-]+\.public\.blob\.vercel-storage\.com$/i.test(url.hostname) &&
    !url.username && !url.password && !url.port && /\.(mp4|webm)$/i.test(url.pathname) ? url.href : undefined;
}

export type WorkspaceLibraryItem = Pick<WorkspaceEditorRecord, "key" | "name" | "kind" | "draft" | "published"> & {
  image?: string; hidden?: boolean; position?: number;
};

export function WorkspaceContentLibrary({ rows, site, homeSlides = false }: { rows: WorkspaceLibraryItem[]; site: WorkspaceSite; homeSlides?: boolean }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<WorkspaceEntry["kind"] | "all">("all");
  const search = query.trim().toLocaleLowerCase("mn");
  const visible = rows.filter(row =>
    (kind === "all" || row.kind === kind) &&
    (!search || row.name.toLocaleLowerCase("mn").includes(search) || row.key?.includes(search))
  );

  return (
    <div className="staff-panel staff-stack staff-content-library">
      <div className="staff-row staff-row-between">
        <h2>{homeSlides ? "Нүүрний слайдууд" : "Засах агуулгаа сонгоно уу"}</h2>
        {site === "chery" && <div className="staff-row">
          {homeSlides ? <Link className="staff-button staff-primary" href="/workspace?site=chery&tab=content&section=hero&new=hero">
            Слайд нэмэх
          </Link> : <>
            <Link className="staff-button staff-primary" href="/workspace?site=chery&tab=content&section=hero">Нүүрний слайдер</Link>
            <Link className="staff-button" href="/workspace?site=chery&tab=content&new=news">Мэдээ нэмэх</Link>
            <Link className="staff-button" href="/workspace?site=chery&tab=content&new=offer">Санал нэмэх</Link>
          </>}
        </div>}
      </div>
      {!homeSlides && <div className="staff-library-tools staff-form">
        <label>Агуулга хайх
          <span className="staff-search"><Search size={17} aria-hidden="true" />
            <input type="search" value={query} placeholder="Загвар эсвэл агуулгын нэр" onChange={event => setQuery(event.target.value)} />
          </span>
        </label>
        <label>Төрөл
          <select value={kind} onChange={event => setKind(event.target.value as typeof kind)}>
            <option value="all">Бүх төрөл</option>
            {Object.entries(workspaceKinds).filter(([value]) => value !== "hero").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>}
      <p className="staff-muted" role="status">{visible.length} {homeSlides ? "слайд" : "агуулга"}</p>
      {visible.length > 0 ? <ul className="staff-library-list">
        {visible.map(row => <li key={row.key}>
          <Link href={"/workspace?site=" + site + "&tab=content" + (homeSlides ? "&section=hero" : "") + "&key=" + encodeURIComponent(row.key ?? "")} className="staff-library-item">
            <span className="staff-library-image">{row.image
              ? <img src={workspaceAssetUrl(site, row.image)} alt="" loading="lazy" />
              : <ImageIcon size={21} aria-hidden="true" />}</span>
            <span><strong>{row.name}</strong><small>{homeSlides && row.position ? "Дараалал " + row.position : workspaceKinds[row.kind]}</small></span>
            <span className="staff-library-state">{row.draft ? "Ноорог" : row.hidden ? "Нуугдсан" : row.published ? "Нийтэлсэн" : "Анхны хувилбар"}</span>
            <ChevronRight size={17} aria-hidden="true" />
          </Link>
        </li>)}
      </ul> : <p className="staff-muted">{rows.length ? "Хайлтад тохирох агуулга алга." : "Засах агуулга одоогоор алга."}</p>}
    </div>
  );
}
