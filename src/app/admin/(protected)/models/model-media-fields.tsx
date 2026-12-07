"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useState } from "react";
import type { CarModelDetails } from "@/lib/cms";
import { bundledModelVideos, modelExteriorImages, modelHeroImage, removeModelHeroSlide, setModelMobileSlide } from "@/lib/model-media";
import { Field } from "../_ui/form";
import { ImageField } from "../_ui/image-field";

const specFields = [
  ["engine", "Хөдөлгүүр"], ["power", "Хүчин чадал"], ["torque", "Эргүүлэх хүч"],
  ["transmission", "Хурдны хайрцаг"], ["drivetrain", "Хөтлөгч"], ["seats", "Суудлын тоо"],
  ["length", "Урт"], ["wheelbase", "Тэнхлэг хоорондын зай"], ["groundClearance", "Газраас тэнхлэг хүртэлх өндөр"],
  ["topSpeed", "Дээд хурд"], ["fuel", "Түлш"],
] as const;

type Details = {
  cardImage?: string;
  cardImageHidden?: boolean;
  heroImageHidden?: boolean;
  heroImageMobile?: string;
  heroSlides?: string[];
  heroSlidesMobile?: string[];
  showcase?: { hero?: string; exterior?: Slide[] };
  exteriorImagesOverride?: string[];
  galleryImages?: string[];
  colorImages?: { image: string }[];
  exteriorImages?: string[];
  brochure?: string;
  film?: CarModelDetails["film"];
  video?: CarModelDetails["video"];
  specs?: Record<string, string>;
};
type Slide = { image: string; caption: string; imageMobile?: string };

function readDetails(raw: string): Details | null {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function galleryOf(details: Details): Slide[] {
  if (Array.isArray(details.showcase?.exterior)) return details.showcase.exterior;
  const images = modelExteriorImages(details, details.exteriorImages ?? []);
  return images.map((image) => ({ image, caption: "" }));
}

function replaceGallery(details: Details, gallery: Slide[]) {
  return Array.isArray(details.showcase?.exterior)
    ? { ...details, showcase: { ...details.showcase, exterior: gallery } }
    : { ...details, exteriorImagesOverride: gallery.map(({ image }) => image) };
}

export function ModelMediaFields({ detailsJson, onChange, fallbackCardImage, fallbackHeroImage }: {
  detailsJson: string; fallbackCardImage: string; fallbackHeroImage: string; onChange: (update: (previous: string) => string) => void;
}) {
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const details = readDetails(detailsJson);
  if (!details) return <p role="status">Зураг болон үзүүлэлт засахын тулд нарийвчилсан тохиргооны JSON-ийг шалгана уу.</p>;
  const gallery = galleryOf(details);
  const slides = details.heroSlides ?? [];
  const hero = modelHeroImage({ ...details, showcase: undefined }, fallbackHeroImage);

  function patch(update: (previous: Details) => Details) {
    onChange((previous) => {
      const parsed = readDetails(previous);
      return parsed ? JSON.stringify(update(parsed), null, 2) : previous;
    });
  }

  function move(index: number, offset: number) {
    patch((previous) => {
      const next = [...galleryOf(previous)];
      const target = index + offset;
      if (target >= 0 && target < next.length) [next[index], next[target]] = [next[target], next[index]];
      return replaceGallery(previous, next);
    });
  }

  return (
    <>
      <ImageField label="Каталогийн зураг" value={details.cardImageHidden ? "" : details.cardImage ?? ""}
        fallbackUrl={details.cardImageHidden ? undefined : fallbackCardImage}
        onRemove={() => patch((previous) => ({ ...previous, cardImage: undefined, cardImageHidden: true }))}
        onChange={(cardImage) => patch((previous) => ({ ...previous, cardImage, cardImageHidden: undefined }))} />
      <section className="workspace-panel" aria-label="Загварын нүүр зураг">
        <h2>Загварын нүүр зураг</h2>
        {slides.length ? slides.map((image, index) => (
          <div className="grid sm:grid-cols-2 gap-3" key={index}>
            <ImageField label={slides.length > 1 ? `Өргөн зураг ${index + 1}` : "Өргөн зураг"} value={image}
              onChange={(url) => patch((previous) => ({ ...previous, heroSlides: previous.heroSlides?.map((item, position) => position === index ? url : item) }))}
              onRemove={() => patch((previous) => ({ ...previous, ...removeModelHeroSlide(previous, index) }))} />
            <ImageField label={slides.length > 1 ? `Утасны зураг ${index + 1}` : "Утасны зураг"}
              value={details.heroSlidesMobile?.[index] ?? ""} fallbackUrl={image}
              onChange={(url) => patch((previous) => ({ ...previous, ...setModelMobileSlide(previous, index, url) }))}
              onRemove={details.heroSlidesMobile?.[index] ? () => patch((previous) => ({ ...previous, ...setModelMobileSlide(previous, index, "") })) : undefined} />
          </div>
        )) : <div className="grid sm:grid-cols-2 gap-3">
          <ImageField label="Өргөн зураг" value={details.heroImageHidden ? "" : details.showcase?.hero ?? ""}
            fallbackUrl={details.heroImageHidden ? undefined : hero}
            onRemove={() => patch((previous) => ({ ...previous, heroImageHidden: true }))}
            onChange={(url) => patch((previous) => ({ ...previous, heroImageHidden: undefined, showcase: { ...previous.showcase, hero: url } }))} />
          <ImageField label="Утасны зураг" value={details.heroImageMobile ?? ""} fallbackUrl={details.heroImageHidden ? undefined : details.showcase?.hero ?? hero}
            onRemove={details.heroImageMobile ? () => patch((previous) => ({ ...previous, heroImageMobile: undefined })) : undefined}
            onChange={(url) => patch((previous) => ({ ...previous, heroImageMobile: url }))} />
        </div>}
      </section>
      <section className="workspace-panel" aria-label="Гадна үзэмжийн галерей">
        <h2>Гадна үзэмжийн галерей</h2>
        {gallery.length ? (
          <ol className="workspace-gallery" aria-label="Гадна үзэмжийн зургийн дараалал">
            {gallery.map(({ image: url }, index) => (
              <li key={`${url}:${index}`}>
                {/* Direct image requests support session-only uploads. */}
                <img src={url} alt={`Галерейн зураг ${index + 1}`} />
                <div className="workspace-toolbar">
                  <button type="button" aria-label={`Зураг ${index + 1}-ийг урагшлуулах`} title="Урагшлуулах"
                    disabled={replaceIndex !== null || index === 0} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
                  <button type="button" aria-label={`Зураг ${index + 1}-ийг хойшлуулах`} title="Хойшлуулах"
                    disabled={replaceIndex !== null || index + 1 === gallery.length} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
                  <button type="button" aria-label={`Галерейгаас зураг ${index + 1}-ийг хасах`} title="Хасах" disabled={replaceIndex !== null}
                    onClick={() => patch((previous) => replaceGallery(previous, galleryOf(previous).filter((_, item) => item !== index)))}>
                    <X size={17} />
                  </button>
                  <button type="button" aria-label={`Галерейн зураг ${index + 1}-ийг солих`}
                    disabled={replaceIndex !== null} onClick={() => setReplaceIndex(index)}>Солих</button>
                </div>
              </li>
            ))}
          </ol>
        ) : <p className="workspace-muted">Галерейн зураг байхгүй.</p>}
        {replaceIndex !== null && gallery[replaceIndex] ? <div className="workspace-gallery-replace">
          <ImageField key={replaceIndex} label={`Галерейн зураг ${replaceIndex + 1}`} value={gallery[replaceIndex].image} preview={false}
            onChange={(url) => {
              patch((previous) => replaceGallery(previous, galleryOf(previous).map((slide, index) => index === replaceIndex ? { ...slide, image: url } : slide)));
              setReplaceIndex(null);
            }} />
          <button className="workspace-button workspace-replace-cancel" type="button" onClick={() => setReplaceIndex(null)}>Болих</button>
        </div> : <ImageField label="Галерейн шинэ зураг" value="" preview={false}
          onChange={(image) => patch((previous) => replaceGallery(previous, [...galleryOf(previous), { image, caption: "" }]))} />}
      </section>
      <section className="workspace-panel" aria-label="Бичлэг">
        <h2>Бичлэг</h2>
        <VideoField kind="film" label="Гадна үзэмжийн доорх бичлэг" current={details.film} onSelect={(asset) => patch((previous) => ({
          ...previous, film: asset && { src: asset.src, srcMobile: asset.srcMobile, poster: asset.poster, posterMobile: asset.posterMobile, focus: asset.focus, label: asset.name },
        }))} />
        <VideoField kind="video" label="Салоны доорх бичлэг" current={details.video} onSelect={(asset) => patch((previous) => ({
          ...previous, video: asset && { src: asset.src, poster: asset.poster, title: previous.video?.title ?? asset.name, caption: previous.video?.caption },
        }))} />
        {details.video && <div className="grid gap-3">
          <Field label="Бичлэгийн гарчиг"><input className="input" value={details.video.title ?? ""} onChange={(event) => {
            const title = event.target.value;
            patch((previous) => ({ ...previous, video: previous.video && { ...previous.video, title } }));
          }} /></Field>
          <Field label="Бичлэгийн тайлбар"><textarea rows={2} className="input" value={details.video.caption ?? ""} onChange={(event) => {
            const caption = event.target.value;
            patch((previous) => ({ ...previous, video: previous.video && { ...previous.video, caption } }));
          }} /></Field>
        </div>}
      </section>
      <details className="workspace-details">
        <summary>Брошурын холбоос</summary>
        <Field label="Брошурын PDF холбоос">
          <input className="input" value={details.brochure ?? ""} onChange={(event) => {
            const brochure = event.target.value;
            patch((previous) => ({ ...previous, brochure: brochure || undefined }));
          }} />
        </Field>
      </details>
      <details className="workspace-details">
        <summary>Техникийн үзүүлэлт</summary>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          {specFields.map(([key, label]) => <Field label={label} key={key}><input className="input" value={details.specs?.[key] ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              patch((previous) => ({ ...previous, specs: { ...previous.specs, [key]: value } }));
            }} /></Field>)}
        </div>
      </details>
    </>
  );
}

function VideoField({ kind, label, current, onSelect }: {
  kind: "film" | "video";
  label: string;
  current?: { src: string; poster?: string };
  onSelect: (asset: (typeof bundledModelVideos)[number] | undefined) => void;
}) {
  const options = bundledModelVideos.filter((asset) => asset.kind === kind);
  const known = options.some((asset) => asset.src === current?.src);
  return <div className="grid gap-2">
    <Field label={label}>
      <select className="input" value={current?.src ?? ""} onChange={(event) => onSelect(options.find((asset) => asset.src === event.target.value))}>
        <option value="">Бичлэггүй</option>
        {current && !known && <option value={current.src}>Одоогийн бичлэг</option>}
        {options.map((asset) => <option key={asset.src} value={asset.src}>{asset.name}</option>)}
      </select>
    </Field>
    {current && known && <video className="workspace-video-preview" key={current.src} aria-label={`${label} урьдчилсан харагдац`}
      src={current.src} poster={current.poster} controls preload="none" playsInline />}
    {current && <button type="button" className="workspace-button justify-self-start" onClick={() => onSelect(undefined)}>Бичлэг хасах</button>}
  </div>;
}
