import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/jetour/contact";
import { EnhancedLeadForm } from "@/components/jetour/enhanced-lead-form";
import { Navbar } from "@/components/jetour/navbar";
import { PageHeader } from "@/components/jetour/page-header";
import { SHOWROOM_BRANCH } from "@/lib/jetour-data";

const title = "JETOUR байгууллагын автомашины худалдан авалт";
const description = "Байгууллагын хэрэгцээнд тохирох JETOUR загваруудыг харьцуулж, автомашины үнийн санал авах хүсэлт илгээнэ үү.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/fleet" },
  openGraph: { title, description, url: "/fleet" },
};

export default function FleetPage() {
  return (
    <div className="min-h-screen bg-white text-[#17181B]">
      <Navbar />
      <main id="main-content">
        <PageHeader title={title} lead={description} />
        <section className="section-pad bg-[#F5F5F6]">
          <div className="container-page grid items-start gap-8 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
            <div className="max-w-lg">
              <h2 className="type-h2">Загвар сонгох, зөвлөгөө авах</h2>
              <p className="type-lead mt-4">
                Загваруудын техникийн үзүүлэлт, нийтэлсэн үнийг каталогоос харьцуулна уу.
                Бэлэн байгаа загвар, нийлүүлэх хугацаа, үнийн саналыг борлуулалтын зөвлөхөөс лавлах боломжтой.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
                <Link href="/models" className="font-semibold underline underline-offset-4">Загварууд ба үнэ</Link>
                <a href={SHOWROOM_BRANCH.phone1Href} className="font-semibold underline underline-offset-4">
                  Шоурум {SHOWROOM_BRANCH.phone1}
                </a>
              </div>
            </div>
            <EnhancedLeadForm
              type="general"
              title="Байгууллагын үнийн санал авах"
              subtitle="Холбоо барих мэдээллээ үлдээнэ үү. Байгууллагын нэр, автомашины тоо, ашиглах зориулалтыг нэмэлт мэдээлэлд бичиж болно."
              messagePrefix="Байгууллагын автомашины хүсэлт"
              submitLabel="Хүсэлт илгээх"
            />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
