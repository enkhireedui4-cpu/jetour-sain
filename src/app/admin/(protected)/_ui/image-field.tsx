"use client";

import { ImagePlus, Monitor, Smartphone } from "lucide-react";
import { useId, useState } from "react";

export function ImagePreview({ url, mobileUrl, label, alt = "" }: { url: string; mobileUrl?: string; label: string; alt?: string }) {
  const [phone, setPhone] = useState(false);
  const image = phone && mobileUrl ? mobileUrl : url;
  const safe = /^\/(?![\/\\])[^\\\s]*$/.test(image) || /^https:\/\/[^\s]+$/.test(image);
  if (!safe) return null;
  return (
    <div className="workspace-image-preview">
      <div className="workspace-toolbar">
        <span>{label}</span>
        <div className="workspace-switch" aria-label="Урьдчилж харах дэлгэц">
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor size={16} /> Компьютер</button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone size={16} /> Утас</button>
        </div>
      </div>
      <div className={`workspace-image-frame${phone ? " is-phone" : ""}`}>
        {/* The preview requests the same-origin image directly with the admin session. */}
        <img src={image} alt={alt} loading="lazy" />
      </div>
    </div>
  );
}

export function ImageField({ label, value, onChange, preview = true }: {
  label: string; value: string; onChange: (url: string) => void; preview?: boolean;
}) {
  const id = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > 4 * 1024 * 1024) {
      setError("4 МБ хүртэлх зураг сонгоно уу.");
      return;
    }
    setUploading(true);
    try {
      const res = await fetch("/api/admin/images", { method: "POST", body: file });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.url !== "string") throw new Error(data.error || "Зураг байршуулж чадсангүй.");
      onChange(data.url);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Зураг байршуулж чадсангүй.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <fieldset className="workspace-image-field" disabled={uploading}>
      <legend>{label}</legend>
      <div className="workspace-file-row">
        <label htmlFor={id} className="sr-only">{label} URL эсвэл зам</label>
        <input className="input" id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="URL эсвэл сайтын доторх зам" />
        <label className="workspace-button workspace-file">
          <ImagePlus size={17} />
          {uploading ? "Байршуулж байна…" : "Файл сонгох"}
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={label + " файл"}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              void upload(file);
            }} />
        </label>
      </div>
      {error && <p role="alert" className="workspace-error">{error}</p>}
      {preview && <ImagePreview url={value} label="Зургийн харьцаа" />}
    </fieldset>
  );
}
