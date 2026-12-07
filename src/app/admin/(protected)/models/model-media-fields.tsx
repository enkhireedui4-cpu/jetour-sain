"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useState } from "react";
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
  heroImageMobile?: string;
  heroSlides?: string[];
  heroSlidesMobile?: string[];
  showcase?: { hero?: string; exterior?: Slide[] };
  exteriorImagesOverride?: string[];
  galleryImages?: string[];
  colorImages?: { image: string }[];
  exteriorImages?: string[];
  brochure?: string;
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
  const images = details.exteriorImagesOverride ??
    (details.colorImages?.length ? details.colorImages.map(({ image }) => image) : undefined) ??
    (details.galleryImages?.length ? details.galleryImages : details.exteriorImages) ?? [];
  return images.map((image) => ({ image, caption: "" }));
}

function replaceGallery(details: Details, gallery: Slide[]) {
  return Array.isArray(details.showcase?.exterior)
    ? { ...details, showcase: { ...details.showcase, exterior: gallery } }
    : { ...details, exteriorImagesOverride: gallery.map(({ image }) => image) };
}

export function ModelMediaFields({ detailsJson, onChange, fallbackCardImage }: {
  detailsJson: string; fallbackCardImage: string; onChange: (update: (previous: string) => string) => void;
}) {
  const [pendingImage, setPendingImage] = useState("");
  const details = readDetails(detailsJson);
  if (!details) return <p role="status">Зураг болон үзүүлэлт засахын тулд нарийвчилсан тохиргооны JSON-ийг шалгана уу.</p>;
  const gallery = galleryOf(details);
  const hasSlides = (details.heroSlides?.length ?? 0) > 0;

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
      <ImageField label="Каталогийн зураг" value={details.cardImage ?? fallbackCardImage}
        onChange={(cardImage) => patch((previous) => ({ ...previous, cardImage: cardImage || undefined }))} />
      <details className="workspace-details">
        <summary>Загварын хуудасны зураг ба галерей</summary>
        <div className="grid gap-4 mt-4">
          <ImageField label={hasSlides ? "Слайдерын эхний зураг" : "Хуудасны нүүр зураг"}
            value={(hasSlides ? details.heroSlides?.[0] : details.showcase?.hero) ?? ""}
            onChange={(hero) => patch((previous) => hasSlides
              ? { ...previous, heroSlides: [hero || previous.heroSlides![0], ...previous.heroSlides!.slice(1)] }
              : { ...previous, showcase: { ...previous.showcase, hero: hero || undefined } })} />
          <ImageField label="Утсанд харагдах нүүр зураг"
            value={(hasSlides ? details.heroSlidesMobile?.[0] : details.heroImageMobile) ?? ""}
            onChange={(value) => patch((previous) => hasSlides
              ? { ...previous, heroSlidesMobile: [value || previous.heroSlides?.[0] || "", ...(previous.heroSlidesMobile ?? []).slice(1)] }
              : { ...previous, heroImageMobile: value || undefined })} />
          <ol className="workspace-gallery" aria-label="Гадна үзэмжийн зургийн дараалал">
            {gallery.map(({ image: url }, index) => (
              <li key={`${url}:${index}`}>
                {/* Direct image requests support session-only uploads. */}
                <img src={url} alt={`Галерейн зураг ${index + 1}`} />
                <div className="workspace-toolbar">
                  <button type="button" aria-label={`Зураг ${index + 1}-ийг урагшлуулах`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
                  <button type="button" aria-label={`Зураг ${index + 1}-ийг хойшлуулах`} disabled={index + 1 === gallery.length} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
                  <button type="button" aria-label={`Галерейгаас зураг ${index + 1}-ийг хасах`}
                    onClick={() => patch((previous) => replaceGallery(previous, galleryOf(previous).filter((_, item) => item !== index)))}>
                    <X size={17} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <ImageField label="Галерейн шинэ зураг" value={pendingImage} onChange={setPendingImage} preview={false} />
          <button type="button" className="workspace-button justify-self-start" disabled={!pendingImage.trim()}
            onClick={() => {
              patch((previous) => replaceGallery(previous, [...galleryOf(previous), { image: pendingImage.trim(), caption: "" }]));
              setPendingImage("");
            }}>Галерейд нэмэх</button>
        </div>
      </details>
      <Field label="Брошурын холбоос">
        <input className="input" value={details.brochure ?? ""} onChange={(event) => {
          const brochure = event.target.value;
          patch((previous) => ({ ...previous, brochure: brochure || undefined }));
        }} />
      </Field>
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
