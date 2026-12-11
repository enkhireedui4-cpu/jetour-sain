import type { Metadata } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { getAllCarModels, getCarModelById, type CmsCarModel, type ModelSectionItem } from "@/lib/cms";
import { vehicleSchema, breadcrumbList } from "@/lib/schema";
import { modelSeo } from "@/lib/model-seo";
import { JsonLd } from "@/components/jetour/json-ld";
import ModelDetailClient from "./model-detail-client";
import { PhevFaq } from "./phev-faq";

// ISR — 10 мин (600 сек). Next-ийн segment config нь literal байх ёстой,
// import хийсэн тогтмол ажиллахгүй тул тоог шууд бичнэ.
export const revalidate = 600;

/**
 * Брошюрын PDF public дотор байхгүй байхад товч 404 руу аваачихгүйн тулд —
 * файл байхгүй бол brochure-ыг цэвэрлэнэ. PDF-ээ нэмэнгүүт товч өөрөө гарч ирнэ.
 */
function withExistingBrochure(model: CmsCarModel): CmsCarModel {
  const brochure = model.details.brochure;
  if (!brochure?.startsWith("/")) return model;
  if (existsSync(join(process.cwd(), "public", brochure))) return model;
  return { ...model, details: { ...model.details, brochure: undefined } };
}

// JETOUR Global G700, Magnetic Ride Control + Air Suspension.
const g700Suspension: ModelSectionItem = {
  image: "/models/g700/tech/suspension.webp",
  label: "Түдгэлзүүлэлт",
  title: "MRC амортизатор ба агаарын түдгэлзүүлэлт",
  text: "Энэ тоноглолтой хувилбарт кузовын өндөр болон амортизаторын хатуулгийг тохируулах боломжтой.",
  alt: "JETOUR G700 — агаарын түдгэлзүүлэлт болон явах эд ангийн бүтэц",
};

function withG700Suspension(model: CmsCarModel): CmsCarModel {
  const sections = model.details.sections;
  if (model.id !== "g700" || !sections) return model;

  return {
    ...model,
    details: {
      ...model.details,
      sections: sections.map((section) =>
        section.id === "power" && section.kind === "strip" &&
          !section.items.some((item) => item.image === g700Suspension.image)
          ? { ...section, items: [...section.items, g700Suspension] }
          : section,
      ),
    },
  };
}

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const models = await getAllCarModels();
  return models.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const model = await getCarModelById(id);
  if (!model) return { title: "Загвар олдсонгүй" };

  const img = model.details.colorImages?.[0]?.image ?? model.heroImage;
  const { title, description } = modelSeo(model);

  return {
    // absolute: layout-ын «%s | JETOUR» template-ийг давхардуулахгүй.
    title: { absolute: title },
    description,
    alternates: { canonical: `/models/${model.id}` },
    openGraph: {
      title,
      description,
      images: img ? [{ url: img, alt: model.name }] : undefined,
      type: "website",
      url: `/models/${model.id}`,
    },
  };
}

export default async function ModelDetailPage({ params }: Props) {
  const { id } = await params;
  const model = await getCarModelById(id);

  if (!model) {
    notFound();
  }

  return (
    <>
      {/* Машины бүтэцтэй өгөгдөл — үнэ (`offers`), хөдөлгүүр, суудлын тоо
          зэрэг нь `src/lib/schema.ts` дотор DB-ээс задардаг. Хуучин хувилбар
          нь үнэгүй байсан тул хайлтын хариултад үнэ гардаггүй байв. */}
      <JsonLd data={vehicleSchema(model)} />
      <JsonLd
        data={breadcrumbList([
          { name: "Нүүр", path: "/" },
          { name: "Загварууд", path: "/models" },
          { name: model.name, path: `/models/${model.id}` },
        ])}
      />
      <ModelDetailClient model={withG700Suspension(withExistingBrochure(model))}>
        <PhevFaq model={model} />
      </ModelDetailClient>
    </>
  );
}
