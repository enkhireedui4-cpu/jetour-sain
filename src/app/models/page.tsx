import type { Metadata } from "next";
import { getAllCarModels } from "@/lib/cms";
import { modelCatalogImage } from "@/lib/model-media";
import { Navbar } from "@/components/jetour/navbar";
import { Footer } from "@/components/jetour/contact";
import { PageHeader } from "@/components/jetour/page-header";
import { ModelsListing } from "./models-listing";
import type { VehicleCardModel } from "@/components/jetour/vehicle-card";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Загварууд — JETOUR лайнап",
  description:
    "JETOUR-ийн бүх загвар — X70 Plus, X50, X1, T1, T2, G700. Загвар бүрийн үнэ, ангилал болон дэлгэрэнгүй мэдээллийг эндээс үзнэ үү.",
  alternates: { canonical: "/models" },
};

export default async function ModelsPage() {
  const all = await getAllCarModels();
  const sorted = [...all].sort((a, b) => {
    const av = a.status === "available" ? 0 : 1;
    const bv = b.status === "available" ? 0 : 1;
    if (av !== bv) return av - bv;
    return a.order - b.order;
  });

  const cards: VehicleCardModel[] = sorted.map((m) => ({
    id: m.id,
    name: m.name,
    image: modelCatalogImage(m, m.details),
    startingPrice: m.startingPrice ?? null,
    price: m.price,
    priceNote: m.priceNote ?? null,
    status: m.status,
    series: m.series,
    powertrains: m.details.variants?.map((v) => v.powertrain),
    specs: {
      engine: m.specs.engine,
      power: m.specs.power,
      torque: m.specs.torque,
      drivetrain: m.specs.drivetrain,
      transmission: m.specs.transmission,
      fuel: m.specs.fuel,
    },
  }));

  return (
    <div className="min-h-screen bg-white text-[#17181B]">
      <Navbar />

      <main id="main-content">
      <PageHeader
        title="Загварууд"
        lead="JETOUR-ийн бүх лайнапыг нэг дороос"
      />
      <ModelsListing models={cards} />
      </main>

      <Footer />
    </div>
  );
}
