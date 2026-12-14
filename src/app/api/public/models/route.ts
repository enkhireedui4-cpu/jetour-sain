import { NextResponse } from "next/server";
import { getAllCarModels } from "@/lib/cms";
import { REVALIDATE_SECONDS } from "@/lib/image";

export const revalidate = 600;

export async function GET() {
  const models = await getAllCarModels();
  const list = models
    .filter((m) => m.status === "available")
    .map((m) => ({
      id: m.id,
      name: m.name,
      heroImage: m.details.colorImages?.[0]?.image ?? m.details.galleryImages?.[0] ?? m.heroImage,
      price: m.price,
      priceNote: m.priceNote ?? null,
      startingPrice: m.startingPrice ?? null,
      status: m.status,
    }));
  return NextResponse.json(
    { ok: true, models: list },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
      },
    },
  );
}
