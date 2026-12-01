import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, MapPin, Phone } from "lucide-react";
import { Footer } from "@/components/jetour/contact";
import { EnhancedLeadForm } from "@/components/jetour/enhanced-lead-form";
import { Navbar } from "@/components/jetour/navbar";
import { branchMap, SHOWROOM_BRANCH, SHOWROOM_HOURS } from "@/lib/jetour-data";
import styles from "./fleet.module.css";

const title = "JETOUR байгууллагын борлуулалт";
const description = "Байгууллагынхаа хэрэгцээнд тохирох JETOUR загвараа сонгож, нийлүүлэлтийн хугацаа болон үнийн санал аваарай.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/fleet" },
  openGraph: { title, description, url: "/fleet" },
};

export default function FleetPage() {
  const showroom = SHOWROOM_BRANCH;

  return (
    <div className="min-h-screen bg-white text-[#17181B]">
      <Navbar />
      <main id="main-content">
        <section className={styles.intro} aria-labelledby="fleet-title">
          <div className={`container-page ${styles.introGrid}`}>
            <div>
              <h1 id="fleet-title" className={`type-h1 ${styles.title}`}>{title}</h1>
              <p className="type-lead mt-5 max-w-md">{description}</p>
              <div className={styles.actions}>
                <a href="#fleet-quote" className={`btn-primary-jetour ${styles.action}`}>
                  Үнийн санал авах <ArrowDown size={16} aria-hidden="true" />
                </a>
                <Link href="/models" className={`btn-outline-jetour ${styles.action}`}>
                  Загварууд ба үнэ <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className={styles.media}>
              <Image
                src="/showroom/showroom-6.webp"
                alt="Улаанбаатар дахь JETOUR шоурумын танхимд эгнүүлсэн автомашинууд"
                fill
                preload
                sizes="(min-width: 1360px) 700px, (min-width: 1024px) 52vw, 94vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <section className={`section-pad ${styles.quoteSection}`} aria-label="Үнийн санал ба шоурумын мэдээлэл">
          <div className={`container-page ${styles.quoteGrid}`}>
            <div id="fleet-quote" className={styles.quoteAnchor} tabIndex={-1}>
              <EnhancedLeadForm
                type="general"
                title="Байгууллагын үнийн санал авах"
                subtitle="Байгууллагын нэр, автомашины тоо, ашиглах зориулалтыг нэмэлт мэдээлэлд бичнэ үү."
                messagePrefix="Байгууллагын автомашины хүсэлт"
                submitLabel="Хүсэлт илгээх"
                className={styles.leadForm}
              />
            </div>

            <aside className={styles.showroom} aria-labelledby="fleet-showroom-title">
              <h2 id="fleet-showroom-title" className="type-h3">JETOUR шоурум</h2>
              <p className="type-small mt-2 max-w-sm">{showroom.address}</p>
              <div className={styles.showroomLinks}>
                <a href={showroom.phone1Href}><Phone size={17} aria-hidden="true" /> {showroom.phone1}</a>
                <a href={branchMap(showroom).mapLink}><MapPin size={17} aria-hidden="true" /> Газрын зураг</a>
              </div>
              <dl className={styles.hours} aria-label="Шоурумын ажиллах цаг">
                {SHOWROOM_HOURS.map(({ day, hours }) => (
                  <div key={day}>
                    <dt>{day}</dt>
                    <dd>{hours}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
