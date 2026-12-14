import { Navbar } from "@/components/jetour/navbar";
import { Hero } from "@/components/jetour/hero";
import { Models } from "@/components/jetour/models";
import { SeriesSplit } from "@/components/jetour/series-split";
import { QuickLinks } from "@/components/jetour/quick-links";
import { Footer } from "@/components/jetour/contact";
import { getAllCarModels } from "@/lib/cms";

export const revalidate = 600;

export default async function Home() {
  const availableModels = (await getAllCarModels())
    .filter((m) => m.status === "available")
    .sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#17181B]">
      <Navbar hero />
      <main id="main-content" className="flex-1">
        <Hero />
        <Models models={availableModels} />
        <SeriesSplit />
        <QuickLinks />
      </main>
      <Footer />
    </div>
  );
}
