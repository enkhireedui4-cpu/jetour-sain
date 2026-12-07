"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { WorkspaceEntry, WorkspaceSite } from "@/lib/workspace-content";
import { formValues, MutationNotice, useWorkspaceMutation } from "./workspace-actions";

const kinds = { model: "Загвар", news: "Мэдээ", showroom: "Шоурум", offer: "Санал" } as const;
type ContentRecord = { key: string; revision: string; entry: WorkspaceEntry; hasDraft: boolean };

function previewPath(value: string) {
  const managedPath = /^(?:https:\/\/jetour\.mn)?(\/cms-media\/[a-f0-9-]+)$/i.exec(value.trim());
  return managedPath?.[1] ?? null;
}

export function WorkspaceContentForm({ site, record, catalog = [] }: {
  site: WorkspaceSite; record?: ContentRecord;
  catalog?: { key: string; kind: WorkspaceEntry["kind"]; name: string }[];
}) {
  const router = useRouter();
  const mutation = useWorkspaceMutation();
  const [kind, setKind] = useState<WorkspaceEntry["kind"]>(record?.entry.kind ?? "model");
  const [image, setImage] = useState(record?.entry.image ?? "");
  const [gallery, setGallery] = useState(record?.entry.gallery ?? []);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const endpoint = "/api/workspace/content/" + site;
  const coverPreview = previewPath(image);

  async function upload(file: File | undefined, galleryPhoto: boolean) {
    if (!file) return;
    setUploadError("");
    if (file.size > 4 * 1024 * 1024) { setUploadError("4 МБ хүртэлх зураг сонгоно уу."); return; }
    setUploading(true);
    try {
      const response = await fetch(endpoint + "/images", { method: "POST", body: file });
      const result = await response.json();
      if (!response.ok || typeof result.url !== "string") throw new Error(result.error || "Зураг байршуулж чадсангүй.");
      if (galleryPhoto) setGallery((photos) => [...photos, result.url]);
      else setImage(result.url);
    } catch (failure) {
      setUploadError(failure instanceof Error ? failure.message : "Зураг байршуулж чадсангүй.");
    } finally { setUploading(false); }
  }
  function photoMove(index: number, offset: number) {
    setGallery((photos) => {
      const next = [...photos];
      const to = index + offset;
      if (to >= 0 && to < next.length) [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }
  return <form className="staff-form staff-panel" onSubmit={async (event) => {
    const values = formValues(event);
    const optional = (name: string) => String(values[name] ?? "").trim() || undefined;
    const price = optional("price");
    const title = { mn: optional("titleMn"), en: optional("titleEn") };
    const description = { mn: optional("bodyMn"), en: optional("bodyEn") };
    const key = record?.key || optional("key");
    const result = await mutation.request(endpoint, {
      action: "save", key, revision: record?.revision ?? null,
      entry: {
        kind, title: title.mn || title.en ? title : undefined,
        description: description.mn || description.en ? description : undefined,
        priceMnt: price ? Number(price) : undefined, image: image.trim() || undefined,
        gallery: gallery.length ? gallery : undefined, brochure: optional("brochure"),
      },
    });
    if (result && key && !record) router.replace(`/workspace?site=${site}&tab=content&key=${encodeURIComponent(key)}`);
  }}>
    <div className="staff-row staff-row-between">
      <h2>{record ? record.key : "Шинэ ноорог"}</h2>
      {record && <span className="staff-muted">{record.hasDraft ? "Ноорог" : "Нийтэлсэн хувилбар"}</span>}
    </div>
    <div className="staff-grid">
      <label>Агуулгын ID{!record && catalog.length ? <select name="key" required onChange={(event) => {
        const selected = catalog.find(({ key }) => key === event.target.value);
        if (selected) setKind(selected.kind);
      }}><option value="">Бүртгэл сонгох</option>{catalog.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}</select> :
        <input name="key" defaultValue={record?.key ?? ""} readOnly={Boolean(record)} pattern="[a-z0-9][a-z0-9_-]{0,119}" required />}</label>
      <label>Төрөл<select value={kind} onChange={(event) => setKind(event.target.value as WorkspaceEntry["kind"])} disabled={Boolean(record) || Boolean(catalog.length)}>
        {Object.entries(kinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>
    <div className="staff-half">
      <label>Монгол гарчиг<input name="titleMn" maxLength={250} defaultValue={record?.entry.title?.mn} /></label>
      <label>Англи гарчиг<input name="titleEn" maxLength={250} defaultValue={record?.entry.title?.en} /></label>
      <label>Монгол тайлбар<textarea name="bodyMn" rows={4} maxLength={5000} defaultValue={record?.entry.description?.mn} /></label>
      <label>Англи тайлбар<textarea name="bodyEn" rows={4} maxLength={5000} defaultValue={record?.entry.description?.en} /></label>
    </div>
    <div className="staff-grid">
      {(kind === "model" || kind === "offer") && <label>Үнэ ₮<input name="price" type="number" min={0} step={1} defaultValue={record?.entry.priceMnt} /></label>}
      {kind === "model" && <label>Брошурын PDF зам<input name="brochure" defaultValue={record?.entry.brochure} placeholder="/catalogue/model.pdf" /></label>}
    </div>
    <div className="staff-grid">
      <label>Зургийн зам<input type="text" value={image} onChange={(event) => setImage(event.target.value)} /></label>
      <label>Нүүр зураг байршуулах<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(event) => {
        const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void upload(file, false);
      }} /></label>
      {kind === "model" && <label>Галерейд зураг нэмэх<input type="file" accept="image/jpeg,image/png,image/webp"
        disabled={uploading || gallery.length >= 12} onChange={(event) => {
          const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void upload(file, true);
        }} /></label>}
    </div>
    {coverPreview && <img className="max-h-48 max-w-full rounded-md object-contain" src={coverPreview} alt="Нүүр зургийн урьдчилсан харагдац" />}
    {gallery.length > 0 && <ol className="staff-row" aria-label="Зургийн дараалал">
      {gallery.map((photo, index) => {
        const preview = previewPath(photo);
        return <li className="staff-panel staff-stack min-w-0 max-w-full" key={photo + index}>
          {preview
            ? <img src={preview} width={96} height={64} className="aspect-[3/2] object-contain" alt={`Галерейн ${index + 1}-р зураг`} />
            : <span className="staff-muted staff-summary-text">{photo}</span>}
          <div className="staff-row">
            <button type="button" className="staff-button" aria-label="Урагшлуулах" disabled={index === 0} onClick={() => photoMove(index, -1)}>
              <ArrowUp size={16} aria-hidden="true" />
            </button>
            <button type="button" className="staff-button" aria-label="Хойшлуулах" disabled={index + 1 === gallery.length} onClick={() => photoMove(index, 1)}>
              <ArrowDown size={16} aria-hidden="true" />
            </button>
            <button type="button" className="staff-button" onClick={() => setGallery((photos) => photos.filter((_, i) => i !== index))}>Хасах</button>
          </div>
        </li>;
      })}
    </ol>}
    <MutationNotice message={uploadError} failed />
    <MutationNotice message={mutation.message} failed={mutation.failed} />
    <div className="staff-row">
      <button type="submit" className="staff-button" disabled={mutation.pending || uploading}>Ноорог хадгалах</button>
      {record?.hasDraft && <button type="button" className="staff-button staff-primary" disabled={mutation.pending || uploading}
        onClick={() => void mutation.request(endpoint, { action: "publish", key: record.key, revision: record.revision })}>Хадгалсан ноорог нийтлэх</button>}
    </div>
  </form>;
}

export function WorkspaceReleaseControls({ site, releaseId, history }: {
  site: WorkspaceSite; releaseId: string; history: { id: string; label: string }[];
}) {
  const changes = useWorkspaceMutation();
  const url = "/api/workspace/content/" + site;
  return <details className="staff-panel">
    <summary>Нийтлэлийн хувилбарууд</summary>
    <form className="staff-form mt-3" onSubmit={(event) => {
      const form = formValues(event);
      if (window.confirm("Сонгосон хувилбарыг дахин нийтлэх үү?")) {
        void changes.request(url, { action: "restore", releaseId: form.release, expectedVersion: releaseId });
      }
    }}>
      <label>Өмнөх хувилбар<select name="release">
        {history.filter(({ id }) => id !== releaseId).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        <option value="initial">Сайтын анхны агуулга</option>
      </select></label>
      <div className="staff-row">
        <button className="staff-button" disabled={changes.pending}>Хувилбар сэргээх</button>
        <button type="button" className="staff-button" disabled={changes.pending} onClick={() => void changes.request(url, { action: "build" })}>Сайтыг дахин шинэчлэх</button>
      </div>
    </form>
    <MutationNotice message={changes.message} failed={changes.failed} />
  </details>;
}
