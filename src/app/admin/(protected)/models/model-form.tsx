"use client";

import { useState } from "react";
import { Field, SaveButton } from "../_ui/form";
import { modelCutout } from "@/lib/model-media";
import { ReviewLink, useSaveDraft } from "../_ui/editor-workflow";
import type { DraftState } from "@/lib/admin-editor";
import { ModelMediaFields } from "./model-media-fields";

type ModelData = {
  id: string;
  name: string;
  series: string;
  tagline: string;
  shortDesc: string;
  description: string;
  longDescription: string;
  heroImage: string;
  price: string | null;
  priceNote: string | null;
  startingPrice: string | null;
  status: string;
  accent: string;
  order: number;
  detailsJson: string;
  published: boolean;
};

const EMPTY: ModelData = {
  id: "",
  name: "",
  series: "",
  tagline: "",
  shortDesc: "",
  description: "",
  longDescription: "",
  heroImage: "",
  price: "",
  priceNote: "",
  startingPrice: "",
  status: "available",
  accent: "red",
  order: 0,
  detailsJson: "{}",
  published: true,
};

export default function ModelForm({ initial, draft }: { initial?: ModelData; draft?: DraftState }) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState<ModelData>(initial ?? EMPTY);
  const { error, setError, saving, save } = useSaveDraft("models", draft);

  function set<K extends keyof ModelData>(key: K, value: ModelData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (e.currentTarget.querySelector("[data-image-uploading]")) {
      setError("Зураг байршуулж дууссаны дараа нооргоо хадгална уу.");
      return;
    }

    try {
      JSON.parse(form.detailsJson || "{}");
    } catch {
      setError("Нарийвчилсан мэдээлэл (detailsJson) талбар буруу JSON бүтэцтэй байна.");
      return;
    }

    await save(form.id.trim(), form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Загварын холбоосын нэр">
          <input
            value={form.id}
            onChange={(e) => set("id", e.target.value)}
            disabled={isEdit}
            required
            className="input"
            placeholder="x70-plus"
          />
        </Field>
        <Field label="Нэр">
          <input value={form.name} onChange={(e) => set("name", e.target.value)} required className="input" />
        </Field>
        <Field label="Цуврал">
          <input value={form.series} onChange={(e) => set("series", e.target.value)} className="input" />
        </Field>
        <Field label="Уриа үг">
          <input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} className="input" />
        </Field>
      </div>

      <Field label="Богино тайлбар">
        <input value={form.shortDesc} onChange={(e) => set("shortDesc", e.target.value)} className="input" />
      </Field>

      <Field label="Тайлбар">
        <textarea value={form.description} onChange={(e) => set("description", e.target.value)} className="input" rows={3} />
      </Field>

      <Field label="Дэлгэрэнгүй тайлбар">
        <textarea
          value={form.longDescription}
          onChange={(e) => set("longDescription", e.target.value)}
          className="input"
          rows={4}
        />
      </Field>

      <ModelMediaFields detailsJson={form.detailsJson} fallbackCardImage={modelCutout(form)} fallbackHeroImage={form.heroImage}
        onChange={(update) => setForm((current) => ({
        ...current, detailsJson: update(current.detailsJson),
      }))} />

      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Үнэ">
          <input value={form.price ?? ""} onChange={(e) => set("price", e.target.value)} className="input" />
        </Field>
        <Field label="Үнийн тэмдэглэл">
          <input value={form.priceNote ?? ""} onChange={(e) => set("priceNote", e.target.value)} className="input" />
        </Field>
        <Field label="Эхлэх үнэ">
          <input value={form.startingPrice ?? ""} onChange={(e) => set("startingPrice", e.target.value)} className="input" />
        </Field>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <Field label="Статус">
          <select value={form.status} onChange={(e) => set("status", e.target.value)} className="input">
            <option value="available">Зарагдаж байна</option>
            <option value="coming-soon">Тун удахгүй</option>
          </select>
        </Field>
        <Field label="Өнгө">
          <select value={form.accent} onChange={(e) => set("accent", e.target.value)} className="input">
            <option value="red">red</option>
            <option value="blue">blue</option>
          </select>
        </Field>
        <Field label="Дараалал">
          <input
            type="number"
            value={form.order}
            onChange={(e) => set("order", Number(e.target.value))}
            className="input"
          />
        </Field>
        <Field label="Нийтлэгдсэн">
          <select
            value={form.published ? "1" : "0"}
            onChange={(e) => set("published", e.target.value === "1")}
            className="input"
          >
            <option value="1">Тийм</option>
            <option value="0">Үгүй</option>
          </select>
        </Field>
      </div>


      <div className="flex gap-3">
        <SaveButton saving={saving} />
        <ReviewLink kind="models" id={initial?.id} />
      </div>
    </form>
  );
}

