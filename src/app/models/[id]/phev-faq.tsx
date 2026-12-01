import Link from "next/link";
import { FaqSection } from "@/components/jetour/faq-section";
import type { CmsCarModel } from "@/lib/cms";

export function PhevFaq({ model }: { model: CmsCarModel }) {
  if (!["t1-phev", "t2-phev", "g700"].includes(model.id)) return null;

  const drivetrain = model.specs.drivetrain?.trim();
  const specRows = model.details.specGroups?.flatMap(({ rows }) => rows) ?? [];
  const chargingPort = specRows.find(({ label }) => label === "Цэнэглэх залгуур")?.value;
  const electricRange = specRows.find(({ label }) => label === "Цэвэр цахилгаан туулах зай")?.value
    ?? model.highlights.find(({ label }) => label === "Цахилгаанаар туулах зай")?.value;

  return (
    <FaqSection
      title={`${model.name} загварын түгээмэл асуултууд`}
      items={[
        {
          question: "PHEV гэж юу вэ?",
          answer: "PHEV нь бензин хөдөлгүүр, цахилгаан мотортой бөгөөд батарейг нь гаднын эх үүсвэрт залгаж цэнэглэдэг автомашин юм.",
        },
        ...(drivetrain ? [{
          question: "Энэ загвар ямар хөтлөгчтэй вэ?",
          answer: <>{model.name} загварын хөтлөгчийн төрөл нь {drivetrain}.</>,
        }] : []),
        ...(chargingPort ? [{
          question: "Ямар цэнэглэх залгууртай вэ?",
          answer: <>{model.name} нь {chargingPort} төрлийн цэнэглэх залгууртай.</>,
        }] : []),
        ...(electricRange ? [{
          question: "Зөвхөн цахилгаанаар хэдэн км явах вэ?",
          answer: <>Загварын үзүүлэлтэд цахилгаанаар туулах зайг {electricRange} гэж заасан. Бодит зай нь температур, замын нөхцөл, жолоодлогоос хамаарна.</>,
        }] : []),
        {
          question: "Үнэ хаанаас харах, туршилтын жолоодлого хэрхэн захиалах вэ?",
          answer: <>
            Нийтэлсэн үнийг <Link href="/models">загварын каталогоос</Link> харна уу.
            Туршилтын жолоодлого захиалах бол <Link href={`/info-request?type=test-drive&model=${encodeURIComponent(model.name)}`}>хүсэлт илгээнэ үү</Link>.
          </>,
        },
      ]}
    />
  );
}
