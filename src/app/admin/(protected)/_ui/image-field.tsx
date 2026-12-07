"use client";

import { ImagePlus, Monitor, Smartphone, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const imagePath = (value: string) => /^\/(?![\/\\])[^\\\s]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value);

export function ImagePreview({ url, mobileUrl, label, alt = "" }: { url: string; mobileUrl?: string; label: string; alt?: string }) {
  const [phone, setPhone] = useState(false);
  const useMobile = Boolean(mobileUrl && (phone || !imagePath(url)));
  const image = useMobile && mobileUrl ? mobileUrl : url;
  if (!imagePath(image)) return null;
  return (
    <div className="workspace-image-preview">
      <div className="workspace-toolbar">
        <span>{label}</span>
        <div className="workspace-switch" aria-label="Урьдчилж харах дэлгэц">
          <button type="button" disabled={!imagePath(url)} aria-pressed={!phone && !useMobile} onClick={() => setPhone(false)}><Monitor size={16} /> Компьютер</button>
          <button type="button" aria-pressed={phone || useMobile} onClick={() => setPhone(true)}><Smartphone size={16} /> Утас</button>
        </div>
      </div>
      <div className={`workspace-image-frame${phone || useMobile ? " is-phone" : ""}`}>
        {/* The preview requests the same-origin image directly with the admin session. */}
        <img src={image} alt={alt} loading="lazy" />
      </div>
    </div>
  );
}

export function ImageField({ label, value, onChange, onRemove, fallbackUrl, preview = true }: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  onRemove?: () => void;
  fallbackUrl?: string;
  preview?: boolean;
}) {
  const id = useId();
  const link = useRef<HTMLInputElement>(null);
  const uploadRequest = useRef<AbortController>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => uploadRequest.current?.abort(), []);

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > 4 * 1024 * 1024) {
      setError("4 МБ хүртэлх зураг сонгоно уу.");
      return;
    }
    const operation = new AbortController();
    uploadRequest.current = operation;
    setUploading(true);
    try {
      const res = await fetch("/api/admin/images", { method: "POST", body: file, signal: operation.signal });
      const data = await res.json().catch(() => ({}));
      if (operation.signal.aborted) return;
      if (!res.ok || typeof data.url !== "string") throw new Error(data.error || "Зураг байршуулж чадсангүй.");
      onChange(data.url);
    } catch (failure) {
      if (!operation.signal.aborted) setError(failure instanceof Error ? failure.message : "Зураг байршуулж чадсангүй.");
    } finally {
      if (!operation.signal.aborted) setUploading(false);
    }
  }

  return (
    <fieldset className="workspace-image-field" disabled={uploading} data-image-uploading={uploading || undefined}>
      <legend>{label}</legend>
      {preview && <div className="workspace-field-photo">
        {imagePath(value || fallbackUrl || "")
          ? <img src={value || fallbackUrl} alt={label} />
          : <span className="workspace-muted">Зураг сонгоогүй</span>}
      </div>}
      <div className="workspace-file-row">
        <label className="workspace-button workspace-file">
          <ImagePlus size={17} />
          {uploading ? "Байршуулж байна…" : value || fallbackUrl ? "Зураг солих" : "Зураг нэмэх"}
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`${label} ${value || fallbackUrl ? "солих" : "нэмэх"}`}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void upload(file);
            }} />
        </label>
        {(value || fallbackUrl) && onRemove && <button type="button" className="workspace-button" onClick={onRemove}><X size={16} />Зураг хасах</button>}
      </div>
      {error && <p role="alert" className="workspace-error">{error}</p>}
      <details className="workspace-media-link">
        <summary>Зургийн холбоос</summary>
        <label htmlFor={id} className="sr-only">{label} холбоос</label>
        <div className="workspace-file-row">
          <input ref={link} key={value} className="input" id={id} defaultValue={value} placeholder={fallbackUrl || "/зураг.webp"} />
          <button type="button" className="workspace-button" onClick={() => {
            const raw = link.current?.value.trim() ?? "";
            const origin = window.location.origin;
            const url = raw.startsWith(origin + "/") ? raw.slice(origin.length) : raw;
            if (!url.startsWith("/") || !imagePath(url)) { setError("Сайтын доторх зургийн холбоос оруулна уу."); return; }
            setError("");
            onChange(url);
          }}>Хэрэглэх</button>
        </div>
      </details>
    </fieldset>
  );
}
