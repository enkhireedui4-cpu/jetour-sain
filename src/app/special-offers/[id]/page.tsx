import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPromotionById, getAllPromotions, getCarModelById } from "@/lib/cms";
import { localImageSize } from "@/lib/image-size";
import OfferDetailClient from "./offer-detail-client";

export const revalidate = 600;

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const offers = await getAllPromotions();
  return offers.map((o) => ({ id: o.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const offer = await getPromotionById(id);
  if (!offer) return { title: "Санал олдсонгүй" };

  return {
    title: offer.title,
    description: offer.desc,
    alternates: { canonical: `/special-offers/${offer.id}` },
    openGraph: {
      title: `${offer.title} | JETOUR`,
      description: offer.desc,
      images: [{ url: offer.poster, alt: offer.title }],
      type: "website",
      url: `/special-offers/${offer.id}`,
    },
  };
}

export default async function OfferDetailPage({ params }: Props) {
  const { id } = await params;
  const offer = await getPromotionById(id);
  if (!offer) notFound();

  const model = offer.modelId ? await getCarModelById(offer.modelId) : null;
  const brochure = model?.details.brochure ?? null;

  const posterSize = await localImageSize(offer.poster);

  return (
    <OfferDetailClient offer={offer} brochure={brochure} posterSize={posterSize} />
  );
}
