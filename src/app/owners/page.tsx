import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Navbar } from "@/components/jetour/navbar";
import { Footer } from "@/components/jetour/contact";
import { FaqSection } from "@/components/jetour/faq-section";
import { BLUR_DATA_URL } from "@/lib/image";
import { SERVICE_BRANCH, branchMap } from "@/lib/jetour-data";

export const metadata: Metadata = {
  title: "Үйлчилгээ ба баталгаа — 3 жил / 100,000 км",
  description:
    "JETOUR-ийн албан ёсны баталгаа: 3 жил буюу 100,000 км. Хөдөлгүүр ба хүч дамжуулах эд ангийн үйлчилгээ — SAIN MOTORS. Үйлчилгээний төв: ТЭЦ-4-ийн баруун хойд талд.",
  alternates: { canonical: "/owners" },
};

type Block = {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  body: string;
};

const BLOCKS: Block[] = [
  {
    image: "/warranty/vehicle.webp",
    alt: "JETOUR X1 — гудамжинд",
    eyebrow: "Баталгаат үйлчилгээ",
    title: "Таны JETOUR-д итгэлтэйгээр зорчих баталгаа",
    body:
      "Тээврийн хэрэгсэл худалдан авсан өдрөөс эхлэн 3 жил буюу 100,000 км хүртэлх хугацаанд баталгаат үйлчилгээнд хамрагдана. Баталгаат үйлчилгээ нь албан ёсны дистрибьютороос олгосон баталгааны нөхцөл, журмын дагуу хэрэгжинэ.",
  },
  {
    image: "/warranty/engine.webp",
    alt: "JETOUR X70 Plus — хөдөлгүүрийн зүсэлт",
    eyebrow: "Хөдөлгүүр ба хүч дамжуулах анги",
    title: "Үйлдвэрлэгчийн стандартын дагуух үйлчилгээ",
    body:
      "Хөдөлгүүр болон хүч дамжуулах эд ангийн найдвартай ажиллагааг баталгаат хугацааны нөхцөлөөр хангана. Шаардлагатай үзлэг, үйлчилгээг эрх бүхий 4S төвд үйлдвэрлэгчийн стандартын дагуу гүйцэтгэнэ.",
  },
];

const SERVICE_IMAGE: string | null = null;

const SERVICE_4S = [
  { en: "Sales", mn: "Борлуулалт" },
  { en: "Spare parts", mn: "Сэлбэг" },
  { en: "Service", mn: "Засвар үйлчилгээ" },
  { en: "Survey", mn: "Санал хүсэлт" },
];

const METRICS = [
  { value: "3 жил", label: "Баталгаат хугацаа" },
  { value: "100,000 км", label: "Баталгаат гүйлт" },
];

export default function OwnersPage() {
  return (
    <div className="min-h-screen bg-white text-[#17181B]">
      <Navbar />

      <main id="main-content">

      <section className="wsvc">
        <div className="container-page">
          <p className="wsvc__eyebrow">Үйлчилгээ ба баталгаа</p>
          <h1 className="wsvc__h1">JETOUR — урт хугацааны найдвартай байдал</h1>
          <p className="wsvc__lead">
            Таны тээврийн хэрэгслийн найдвартай ажиллагааг баталгаат үйлчилгээ болон
            мэргэжлийн засвар үйлчилгээний стандартаар дэмжинэ.
          </p>

          <dl className="wmetric">
            {METRICS.map((m) => (
              <div key={m.label} className="wmetric__item">
                <dd className="wmetric__value">{m.value}</dd>
                <dt className="wmetric__label">{m.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {BLOCKS.map((b, i) => (
        <section
          key={b.image}
          className={`wrnt ${i % 2 === 1 ? "wrnt--flip" : ""} ${
            i % 2 === 1 ? "bg-[#FAFAFB] border-y border-[#EDEEF0]" : "bg-white"
          }`}
        >
          <div className="container-page wrnt__grid">
            <div className="wrnt__media">
              <Image
                src={b.image}
                alt={b.alt}
                fill
                sizes="(min-width: 1024px) 52vw, 100vw"
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                className="object-cover"
              />
            </div>

            <div className="wrnt__copy">
              <p className="wrnt__eyebrow">{b.eyebrow}</p>
              <h2 className="wrnt__title">{b.title}</h2>
              <p className="wrnt__body">{b.body}</p>
            </div>
          </div>
        </section>
      ))}

      {SERVICE_BRANCH && (
        <section className="wrnt wrnt--flip bg-white border-t border-[#EDEEF0]">
          <div className="container-page wrnt__grid">
              {SERVICE_IMAGE ? (
                <div className="wrnt__media">
                  <Image
                    src={SERVICE_IMAGE}
                    alt="JETOUR үйлчилгээний төв — засварын танхим"
                    fill
                    sizes="(min-width: 1024px) 52vw, 100vw"
                    placeholder="blur"
                    blurDataURL={BLUR_DATA_URL}
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="svcloc__panel">
                  <p className="svcloc__panel-eyebrow">4S стандарт</p>
                  <ul className="svcloc__panel-list">
                    {SERVICE_4S.map((s, i) => (
                      <li key={s.en} className="svcloc__panel-item">
                        <span className="svcloc__panel-key">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span>
                          {s.en} — {s.mn}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="svcloc__panel-note">
                    Борлуулалт, сэлбэг, засвар үйлчилгээ, санал хүсэлт — дөрвүүлээ
                    нэг стандартын дор.
                  </p>
                </div>
              )}

              <div className="wrnt__copy">
                <p className="wrnt__eyebrow">Албан ёсны үйлчилгээний төв</p>
                <h2 className="wrnt__title">
                  Таны JETOUR-д зориулсан мэргэжлийн үйлчилгээ
                </h2>
                <p className="wrnt__body">
                  JETOUR автомашины оношилгоо, засвар үйлчилгээ болон баталгаат
                  үйлчилгээг үйлдвэрлэгчийн стандартын дагуу мэргэжлийн төвөөс
                  аваарай.
                </p>

                <div className="svcloc__meta">
                  <div>
                    <p className="svcloc__label">Байршил</p>
                    <p className="svcloc__value">{SERVICE_BRANCH.address}.</p>
                  </div>

                  <div>
                    <p className="svcloc__label" id="svc-phone-label">
                      Лавлах утас
                    </p>
                    <a
                      href={SERVICE_BRANCH.phone1Href}
                      className="svcloc__phone"
                      aria-describedby="svc-phone-label"
                    >
                      {SERVICE_BRANCH.phone1}
                    </a>
                  </div>
                </div>

                <div className="svcloc__actions">
                  <Link
                    href="/info-request?type=test-drive"
                    className="btn-primary-jetour svcloc__cta"
                  >
                    Үзлэг / Тест драйв захиалах
                  </Link>
                  <a
                    href={branchMap(SERVICE_BRANCH).mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="svcloc__link"
                  >
                    {SERVICE_BRANCH.mapLabel}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden />
                    <span className="sr-only">(шинэ хуудсанд нээгдэнэ)</span>
                  </a>
                </div>
              </div>
          </div>
        </section>
      )}

      <FaqSection
        title="Үйлчилгээ ба баталгааны түгээмэл асуултууд"
        items={[
          {
            question: "Баталгааны хугацаа хэзээнээс эхэлж, хэзээ дуусах вэ?",
            answer: "Автомашин худалдан авсан өдрөөс эхэлнэ. Хугацаа болон гүйлтийн хязгаарын аль түрүүлж хүрснээр дуусна. Дэлгэрэнгүйг автомашинтай хамт олгосон баталгааны нөхцөлөөс харна уу.",
          },
          ...(SERVICE_BRANCH ? [
            {
              question: "Албан ёсны үйлчилгээний төв хаана байдаг вэ?",
              answer: <>{SERVICE_BRANCH.address}. <Link href="/dealer">Салбарын мэдээлэл харах</Link>.</>,
            },
            {
              question: "Үйлчилгээний төвийн цагийн хуваарь ямар вэ?",
              answer: <>Даваа–Баасан {SERVICE_BRANCH.hoursWeekday}, Бямба {SERVICE_BRANCH.hoursSaturday}. Ням гарагт {SERVICE_BRANCH.hoursSunday.toLowerCase()}.</>,
            },
            {
              question: "Үзлэг, оношилгооны цаг яаж авах вэ?",
              answer: <>Үйлчилгээний төвийн <a href={SERVICE_BRANCH.phone1Href}>{SERVICE_BRANCH.phone1}</a> дугаарт залгаж цаг тохирно уу.</>,
            },
          ] : []),
        ]}
      />

      </main>

      <Footer />
    </div>
  );
}
