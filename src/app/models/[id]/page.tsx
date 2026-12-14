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

export const revalidate = 600;

function withExistingBrochure(model: CmsCarModel): CmsCarModel {
  const brochure = model.details.brochure;
  if (!brochure?.startsWith("/")) return model;
  if (existsSync(join(process.cwd(), "public", brochure))) return model;
  return { ...model, details: { ...model.details, brochure: undefined } };
}

const g700Suspension: ModelSectionItem = {
  image: "/models/g700/tech/suspension.webp",
  imageMobile: "/models/g700/tech/suspension-m.webp",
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
        section.id === "power" && !section.items.some((item) => item.image === g700Suspension.image)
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
