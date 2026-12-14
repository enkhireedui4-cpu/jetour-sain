import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/jetour/navbar";
import { Footer } from "@/components/jetour/contact";
import { ArtImage } from "@/components/jetour/series/art-image";
import { SeriesHero } from "@/components/jetour/series/series-hero";
import { SeriesTribute } from "@/components/jetour/series/series-tribute";
import { SeriesCarousel } from "@/components/jetour/series/series-carousel";
import { getAllCarModels, getCarModelById } from "@/lib/cms";
import { SERIES, getSeries } from "@/lib/series";

export const revalidate = 600;
export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return Object.keys(SERIES).map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSeries((await params).id);
  if (!s) return {};
  const { title, description } = s.meta;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/series/${s.id}` },
    openGraph: { title, description, url: `/series/${s.id}`, type: "website", images: [{ url: s.statement.src }] },
  };
}

const ARCH_ROWS = ["Их биеийн бүтэц", "Хөдөлгүүр / хурдны хайрцаг"];

async function archStats(modelId: string) {
  const m = await getCarModelById(modelId);
  if (!m) return [];
  const rows = (m.details.specGroups ?? []).flatMap((g) => g.rows).filter((r) => ARCH_ROWS.includes(r.label));
  return [...m.highlights, ...rows];
}

export default async function SeriesPage({ params }: Props) {
  const s = getSeries((await params).id);
  if (!s) notFound();

  const [models, stats] = await Promise.all([
    getAllCarModels(),
    s.architecture ? archStats(s.architecture.modelId) : [],
  ]);
  const seriesModels = models
    .filter((m) => m.status === "available" && m.id.startsWith(s.id))
    .sort((a, b) => a.order - b.order);
  const { statement, architecture, cards, milestones } = s;

  return (
    <div className="min-h-screen flex flex-col bg-black">
      <Navbar hero />
      <main id="main-content" className="sp flex-1">
        <SeriesHero id={s.id} name={s.name} hero={s.hero} />
        <SeriesTribute tribute={s.tribute} />

        <section className="sp-screen sp-stat" data-align={statement.align}>
          <ArtImage image={statement} className="sp-bg" />
          <div className="sp-stat__body sp-rise">
            <h2 className="sp-stat__title">{statement.title}</h2>
            {statement.sub && <p className="sp-stat__sub">{statement.sub}</p>}
            {statement.pairs?.map((p) => (
              <dl key={p.label} className="sp-pair">
                <dt>{p.label}</dt>
                <dd>{p.value}</dd>
              </dl>
            ))}
          </div>
        </section>

        {architecture && (
          <section className="sp-screen sp-arch">
            <ArtImage image={architecture} className="sp-bg" />
            <div className="sp-arch__body sp-rise">
              <h2 className="sp-arch__title">
                <img
                  src={architecture.logo.src}
                  alt="GAIA"
                  width={architecture.logo.width}
                  height={architecture.logo.height}
                  className="sp-arch__logo"
                />
                {architecture.title}
              </h2>
              <p className="sp-arch__sub">{architecture.sub}</p>
              <dl className="sp-arch__grid">
                {stats.map((st) => (
                  <div key={st.label} className="sp-pair">
                    <dt>{st.label}</dt>
                    <dd>{st.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}

        <section className="sp-screen sp-cards" data-align={cards.align}>
          {cards.background && <ArtImage image={cards.background} className="sp-bg" />}
          <h2 className="sp-cards__title sp-rise">{cards.title}</h2>
          <SeriesCarousel slides={cards.slides} variant={cards.align} />
        </section>

        {milestones && (
          <section className="sp-screen sp-ms">
            <h2 className="sp-cards__title sp-rise">{milestones.title}</h2>
            <SeriesCarousel slides={milestones.slides} variant="milestone" />
          </section>
        )}

        <section className="sp-screen sp-out">
          <ArtImage image={s.outro} className="sp-bg" />
          <div className="sp-out__body sp-rise">
            <h2 className="sp-out__title">JETOUR {s.name}</h2>
            <ul className="sp-out__models">
              {seriesModels.map((m) => (
                <li key={m.id}>
                  <Link href={`/models/${m.id}`} className="sp-out__link">
                    {m.name.replace(/^JETOUR\s+/, "")}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
