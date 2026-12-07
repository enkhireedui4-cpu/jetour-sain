"use client";

import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Play, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { WorkspaceEntry, WorkspaceSite } from "@/lib/workspace-content";
import { cheryHeroModels, maxHeroVideoBytes } from "@/lib/workspace-hero";
import { formValues, MutationNotice, useWorkspaceMutation } from "./workspace-actions";
import { workspaceAssetUrl, workspaceKinds, type WorkspaceEditorRecord } from "./content-library";

export function WorkspaceContentForm({ site, record }: { site: WorkspaceSite; record: WorkspaceEditorRecord }) {
  const router = useRouter();
  const mutation = useWorkspaceMutation();
  const { kind, defaults, effective } = record;
  const isHero = kind === "hero";
  const [locale, setLocale] = useState<"mn" | "en">("mn");
  const [title, setTitle] = useState(effective.title ?? {});
  const [description, setDescription] = useState(effective.description ?? {});
  const [image, setImage] = useState(effective.image);
  const [mobileImage, setMobileImage] = useState(effective.mobileImage);
  const [gallery, setGallery] = useState(effective.gallery ?? []);
  const [video, setVideo] = useState<string | null>(effective.video ?? null);
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [newKey] = useState(() => kind + "-" + crypto.randomUUID());
  const endpoint = "/api/workspace/content/" + site;
  const editorUrl = "/workspace?site=" + site + "&tab=content" + (isHero ? "&section=hero" : "");
  const key = record.key ?? newKey;
  const cover = workspaceAssetUrl(site, image);
  const mobileCover = workspaceAssetUrl(site, mobileImage) ?? cover;
  const videoPreview = workspaceAssetUrl(site, video);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function changeMedia() {
    setDirty(true);
    setUploadError("");
  }

  async function upload(files: File[], target: "cover" | "mobile" | "gallery" | "video") {
    if (!files.length) return;
    changeMedia();
    const videoUpload = target === "video";
    if (files.some(file => file.size > (videoUpload ? maxHeroVideoBytes : 4 * 1024 * 1024))) {
      setUploadError(videoUpload ? "4 МБ хүртэлх MP4 файл сонгоно уу. Том бичлэгийг холбоосоор оруулна." : "Зураг бүр 4 МБ хүртэл хэмжээтэй байна.");
      return;
    }
    if (target === "gallery" && gallery.length + files.length > 12) {
      setUploadError("Галерейд 12 хүртэл зураг оруулна.");
      return;
    }
    setUploading(true);
    try {
      for (const file of files) {
        const response = await fetch(videoUpload ? "/api/workspace/hero/video" : endpoint + "/images", { method: "POST", body: file });
        const result = await response.json().catch(() => null);
        if (!response.ok || typeof result?.url !== "string") throw new Error(result?.error || "Файл байршуулж чадсангүй.");
        if (target === "gallery") setGallery(current => [...current, result.url]);
        else if (target === "video") setVideo(result.url);
        else if (target === "mobile") setMobileImage(result.url);
        else {
          if (isHero && (mobileImage === defaults.mobileImage || mobileImage === image)) setMobileImage(undefined);
          setImage(result.url);
        }
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Файл байршуулж чадсангүй.");
    } finally {
      setUploading(false);
    }
  }

  function movePhoto(index: number, offset: number) {
    changeMedia();
    setGallery(photos => {
      const next = [...photos];
      const to = index + offset;
      if (to >= 0 && to < next.length) [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }

  function changedTranslation(values: WorkspaceEntry["title"], original: WorkspaceEntry["title"]) {
    const mn = values?.mn?.trim();
    const en = values?.en?.trim();
    const patch = { mn: mn !== original?.mn ? mn || undefined : undefined, en: en !== original?.en ? en || undefined : undefined };
    return patch.mn || patch.en ? patch : undefined;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    const values = formValues(event);
    if (mutation.pending || uploading) return;
    if (!record.key && !title.mn?.trim() && !title.en?.trim()) {
      setUploadError("Монгол эсвэл англи гарчиг оруулна уу.");
      return;
    }
    if (isHero && !record.bundled && !image) {
      setUploadError("Шинэ слайдад нүүр зураг нэмнэ үү.");
      return;
    }

    const price = String(values.price ?? "").trim();
    const brochure = String(values.brochure ?? "").trim();
    const position = Number(values.position);
    const hidden = values.visible !== "on";
    const result = await mutation.request(endpoint, {
      action: "save", key, revision: record.revision,
      entry: {
        kind, title: changedTranslation(title, defaults.title), description: changedTranslation(description, defaults.description),
        priceMnt: price && Number(price) !== defaults.priceMnt ? Number(price) : undefined,
        image: image !== defaults.image ? image : undefined,
        gallery: JSON.stringify(gallery) !== JSON.stringify(defaults.gallery ?? []) ? gallery : undefined,
        brochure: brochure && brochure !== defaults.brochure ? brochure : undefined,
        video: video !== (defaults.video ?? null) ? video : undefined,
        ...(isHero && {
          mobileImage: mobileImage !== defaults.mobileImage ? mobileImage : undefined,
          heroModel: values.heroModel !== defaults.heroModel ? values.heroModel : undefined,
          position: position !== defaults.position ? position : undefined,
          hidden: hidden !== Boolean(defaults.hidden) ? hidden : undefined,
        }),
      },
    });
    if (!result) return;
    setDirty(false);
    if (!record.key) router.replace(editorUrl + "&key=" + encodeURIComponent(key));
  }

  async function update(action: "publish" | "discard" | "reset") {
    if (action === "discard" && !window.confirm("Хадгалсан нооргийг цуцлах уу?")) return;
    if (action === "reset" && !window.confirm(record.bundled
      ? "Өөрчлөлтийг сайтаас буцааж, анхны агуулгыг сэргээх үү?"
      : "Энэ нийтлэлийг сайтаас буулгах уу?")) return;
    const result = await mutation.request(endpoint, { action, key, revision: record.revision });
    if (result) {
      setDirty(false);
      if (action !== "publish" && !record.bundled && (action === "reset" || !record.published)) {
        router.replace(editorUrl);
      }
    }
  }

  const busy = uploading || mutation.pending;
  const canUsePrice = kind === "model" || kind === "offer";
  const canUseBrochure = kind === "model" || (site === "sain" && kind === "offer");
  const visibleTitle = title[locale] || title.mn || title.en || workspaceKinds[kind];
  const visibleDescription = description[locale] || description.mn || description.en;

  return (
    <form method="post" className="staff-editor" onSubmit={save} onChange={() => setDirty(true)} aria-busy={busy}>
      <div className="staff-editor-heading">
        <div>
          <p className="staff-muted">{workspaceKinds[kind]}</p>
          <h2>{record.name}</h2>
        </div>
        {record.publicUrl && <a className="staff-button" href={record.publicUrl} target="_blank" rel="noreferrer">
          Сайт дээр харах <ExternalLink size={15} aria-hidden="true" />
        </a>}
      </div>
      <div className="staff-editor-grid">
        <div className="staff-stack staff-editor-fields">
          <section className="staff-panel staff-stack" aria-labelledby="workspace-copy-title">
            <h3 id="workspace-copy-title">Гарчиг, тайлбар</h3>
            <div className="staff-view-tabs" role="group" aria-label="Агуулгын хэл">
              <button className="staff-button" type="button" aria-pressed={locale === "mn"} onClick={() => setLocale("mn")}>Монгол</button>
              <button className="staff-button" type="button" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>English</button>
            </div>
            <div className="staff-form">
              <label>{locale === "mn" ? "Монгол гарчиг" : "Англи гарчиг"}
                <input value={title[locale] ?? ""} maxLength={isHero ? 100 : 250} onChange={e => setTitle({ ...title, [locale]: e.target.value })} />
              </label>
              <label>{locale === "mn" ? "Монгол тайлбар" : "Англи тайлбар"}
                <textarea rows={isHero ? 3 : 5} value={description[locale] ?? ""} maxLength={isHero ? 240 : 5000}
                  onChange={e => setDescription({ ...description, [locale]: e.target.value })} />
              </label>
            </div>
          </section>
          {isHero && <section className="staff-panel staff-stack" aria-labelledby="workspace-slide-settings">
            <h3 id="workspace-slide-settings">Слайдын тохиргоо</h3>
            <div className="staff-form staff-grid">
              <label>Холбох загвар
                <select name="heroModel" defaultValue={effective.heroModel ?? "tiggo-8"}>
                  {Object.entries(cheryHeroModels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>Харагдах дараалал<input type="number" name="position" min={1} max={99} required defaultValue={effective.position ?? 5} /></label>
            </div>
            <label className="staff-hero-visibility"><input type="checkbox" name="visible" defaultChecked={effective.hidden !== true} />
              Нүүр хуудсанд харуулах
            </label>
          </section>}
          {(canUsePrice || canUseBrochure) && <section className="staff-panel staff-stack" aria-labelledby="workspace-model-info">
            <h3 id="workspace-model-info">Үнэ, брошур</h3>
            <div className="staff-form staff-grid">
              {canUsePrice && <label>Үнэ (₮)<input name="price" type="number" min={0} step={1} defaultValue={effective.priceMnt} /></label>}
              {canUseBrochure && <label>Брошурын холбоос<input name="brochure" defaultValue={effective.brochure}
                placeholder="/catalogue/model.pdf" /></label>}
            </div>
          </section>}
          <section className="staff-panel staff-stack" aria-labelledby="workspace-media-title">
            <h3 id="workspace-media-title">Зураг, бичлэг</h3>
            <div className="staff-media-feature">
              {cover && <img src={cover} alt="Нүүр зургийн урьдчилсан харагдац" />}
              <div className="staff-stack">
                <strong>Нүүр зураг</strong>
                <div className="staff-row">
                  <label className="staff-button staff-upload">
                    <Upload size={16} aria-hidden="true" />{image ? "Зураг солих" : "Зураг нэмэх"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
                      const files = [...(event.currentTarget.files ?? [])];
                      event.currentTarget.value = "";
                      void upload(files, "cover");
                    }} />
                  </label>
                  {image && image !== defaults.image && <button className="staff-button" type="button"
                    onClick={() => {
                      changeMedia();
                      if (isHero && (!mobileImage || mobileImage === image)) setMobileImage(defaults.mobileImage);
                      setImage(defaults.image);
                    }}>
                    {defaults.image ? "Анхны зураг сэргээх" : "Зураг хасах"}
                  </button>}
                </div>
              </div>
            </div>
            {isHero ? <div className="staff-media-gallery">
              <div className="staff-media-feature">
                {mobileCover && <img className="staff-hero-mobile-image" src={mobileCover} alt="Утсанд харагдах зураг" />}
                <div className="staff-stack">
                  <strong>Утасны зураг</strong>
                  <div className="staff-row">
                    <label className="staff-button staff-upload">
                      <Upload size={16} aria-hidden="true" /> Утасны зураг сонгох
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
                        const files = [...(event.currentTarget.files ?? [])];
                        event.currentTarget.value = "";
                        void upload(files, "mobile");
                      }} />
                    </label>
                    {image && mobileImage !== image && <button type="button" className="staff-button" disabled={busy}
                      onClick={() => { changeMedia(); setMobileImage(image); }}>Нүүр зургийг ашиглах</button>}
                  </div>
                </div>
              </div>
            </div> : <div className="staff-media-gallery">
              <div className="staff-row staff-row-between">
                <strong>Галерей ({gallery.length}/12)</strong>
                <label className="staff-button staff-upload">
                  <ImagePlus size={16} aria-hidden="true" /> Зураг нэмэх
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy || gallery.length >= 12}
                    onChange={event => {
                      const files = [...(event.currentTarget.files ?? [])];
                      event.currentTarget.value = "";
                      void upload(files, "gallery");
                    }} />
                </label>
              </div>
              {gallery.length > 0 && <ol className="staff-gallery-grid" aria-label="Зургийн дараалал">
                {gallery.map((path, index) => <li key={path + index}>
                  <img src={workspaceAssetUrl(site, path)} alt={"Галерейн " + (index + 1) + "-р зураг"} loading="lazy" />
                  <div className="staff-photo-actions">
                    <button className="staff-button" type="button" aria-label={(index + 1) + "-р зургийг урагшлуулах"}
                      disabled={index === 0 || busy} onClick={() => movePhoto(index, -1)}><ArrowUp size={15} aria-hidden="true" /></button>
                    <button className="staff-button" type="button" aria-label={(index + 1) + "-р зургийг хойшлуулах"}
                      disabled={index === gallery.length - 1 || busy} onClick={() => movePhoto(index, 1)}><ArrowDown size={15} aria-hidden="true" /></button>
                    <button className="staff-button" type="button" aria-label={(index + 1) + "-р зураг хасах"}
                      disabled={busy} onClick={() => { changeMedia(); setGallery(photos => photos.filter((_, i) => i !== index)); }}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>)}
              </ol>}
            </div>}
            <div className="staff-media-video staff-stack">
              <strong><Play size={16} aria-hidden="true" /> Бичлэг</strong>
              {videoPreview && <video aria-label="Слайдын бичлэгийн урьдчилсан харагдац" src={videoPreview} poster={cover} controls playsInline preload="metadata" />}
              {isHero && <div className="staff-row">
                <label className="staff-button staff-upload">
                  <Upload size={16} aria-hidden="true" />{video ? "Бичлэг солих" : "Бичлэг нэмэх"}
                  <input type="file" accept="video/mp4,.mp4" disabled={busy} onChange={event => {
                    const files = [...(event.currentTarget.files ?? [])];
                    event.currentTarget.value = "";
                    void upload(files, "video");
                  }} />
                </label>
                <span className="staff-muted">MP4 · 4 МБ хүртэл</span>
              </div>}
              {isHero ? <details className="staff-form">
                <summary>Бичлэгийн холбоос оруулах</summary>
                <label>MP4 эсвэл WebM холбоос
                  <input type="text" value={video ?? ""} onChange={event => setVideo(event.target.value.trim() || null)} />
                </label>
              </details> : <div className="staff-form">
                <label>MP4 эсвэл WebM бичлэгийн холбоос
                  <input type="text" value={video ?? ""} onChange={event => setVideo(event.target.value.trim() || null)} />
                </label>
              </div>}
              <div className="staff-row">
                {video && <button className="staff-button" type="button" disabled={busy} onClick={() => {
                  changeMedia();
                  setVideo(null);
                }}>Бичлэг хасах</button>}
                {defaults.video && video !== defaults.video && <button className="staff-button" type="button" disabled={busy}
                  onClick={() => { changeMedia(); setVideo(defaults.video ?? null); }}>Анхны бичлэг сэргээх</button>}
              </div>
            </div>
          </section>
        </div>
        <aside aria-labelledby="workspace-preview-title" className="staff-panel staff-stack staff-editor-preview">
          <h3 id="workspace-preview-title">Урьдчилж харах</h3>
          <div className="staff-preview-card">
            {cover && <img src={cover} alt="" />}
            <div>
              <strong>{visibleTitle}</strong>
              {visibleDescription && <p>{visibleDescription}</p>}
            </div>
          </div>
        </aside>
      </div>
      <div className="staff-panel staff-stack staff-editor-footer">
        <MutationNotice message={uploadError} failed />
        <MutationNotice message={mutation.message} failed={mutation.failed} />
        {uploading && <p role="status" className="staff-muted">Файл байршуулж байна…</p>}
        <div className="staff-row staff-row-between">
          <span className="staff-muted">{dirty ? "Хадгалаагүй өөрчлөлт байна" : record.draft ? "Ноорог хадгалсан" : record.published ? "Нийтэлсэн хувилбар" : record.bundled ? "Сайтын анхны агуулга" : "Шинэ агуулга"}</span>
          <div className="staff-row">
            {record.draft && <button type="button" className="staff-button" disabled={busy} onClick={() => void update("discard")}>Ноорог цуцлах</button>}
            {record.published && !record.draft && <button type="button" className="staff-button" disabled={busy || dirty}
              onClick={() => void update("reset")}>{record.bundled ? "Анхны агуулга сэргээх" : "Сайтаас буулгах"}</button>}
            <button type="submit" className="staff-button" disabled={busy || !dirty}>Ноорог хадгалах</button>
            {record.draft && <button type="button" className="staff-button staff-primary" disabled={busy || dirty}
              onClick={() => void update("publish")}>Нийтлэх</button>}
          </div>
        </div>
      </div>
    </form>
  );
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
