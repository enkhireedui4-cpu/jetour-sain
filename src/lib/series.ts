export type SeriesImage = { src: string; mobile?: string };

export type SeriesSlide = SeriesImage & {
  title?: string;
  text: string;
  date?: string;
};

export type Series = {
  id: "t" | "g";
  name: string;
  meta: { title: string; description: string };
  hero: {
    video: string;
    poster: string;
    slogan: SeriesImage & { alt: string; width: number; height: number };
  };
  tribute: { title: string; lines: string[]; images: string[] };
  statement: SeriesImage & {
    title: string;
    sub?: string;
    pairs?: { label: string; value: string }[];
    align: "center" | "start";
  };
  architecture?: SeriesImage & {
    logo: { src: string; width: number; height: number };
    title: string;
    sub: string;
    modelId: string;
  };
  cards: { title: string; background?: SeriesImage; align: "center" | "start"; slides: SeriesSlide[] };
  milestones?: { title: string; slides: SeriesSlide[] };
  outro: SeriesImage;
};

const T: Series = {
  id: "t",
  name: "T SERIES",
  meta: {
    title: "JETOUR T цуврал — Хил хязгаарыг давсан аялал",
    description:
      "JETOUR T цувралын бартаат замын SUV-ууд: T1, T2 болон хосолсон хөдөлгүүртэй хувилбарууд. Хүч чадал, найдвартай байдал, ухаалаг технологи.",
  },
  hero: {
    video: "/series/t/hero.mp4",
    poster: "/series/t/hero-poster.webp",
    slogan: { src: "/series/t/slogan.webp", alt: "Drive Your Future", width: 406, height: 29 },
  },
  tribute: {
    title: "Эрэлхийлэгч хүн бүрт зориулав",
    lines: [
      "Эхний алхмаа хийсэн хүнд ертөнц хэзээ ч нүүр буруулдаггүй",
      "Алсыг харж, тууштай алхсаар",
      "Зорьсон газраа хүрэхээс илүү үл мэдэгдэхийг нээхийг эрмэлздэг",
    ],
    images: ["/series/t/tribute-1.webp", "/series/t/tribute-2.webp", "/series/t/tribute-3.webp"],
  },
  statement: {
    src: "/series/t/statement.webp",
    mobile: "/series/t/statement-m.webp",
    title: "Хил хязгаарыг давсан аялал",
    sub: "Эрэлхийлэл · Бартаат зам · Эрх чөлөө",
    align: "center",
  },
  cards: {
    title: "Үндсэн давуу тал",
    background: { src: "/series/t/cards-bg.webp", mobile: "/series/t/cards-bg-m.webp" },
    align: "center",
    slides: [
      {
        src: "/series/t/card-power.webp",
        mobile: "/series/t/card-power-m.webp",
        title: "Хүч чадал",
        text: "Өндөр гүйцэтгэл, хэмнэлт, аюулгүй байдал.\nДэлхийн хэрэглэгчдийн олон талт хэрэгцээг хангана.",
      },
      {
        src: "/series/t/card-offroad.webp",
        mobile: "/series/t/card-offroad-m.webp",
        title: "Бартаат зам",
        text: "Зөвхөн хүчирхэг бус,\nаюулгүй, найдвартай, тухтай.",
      },
      {
        src: "/series/t/card-smart.webp",
        mobile: "/series/t/card-smart-m.webp",
        title: "Ухаалаг",
        text: "Энгийн, хялбар, үр дүнтэй.\nХэн ч мэргэжлийн жолооч шиг бартаат замд гарна.",
      },
    ],
  },
  outro: { src: "/series/t/outro.webp" },
};

const G: Series = {
  id: "g",
  name: "G SERIES",
  meta: {
    title: "JETOUR G цуврал — Бартаат замын тансаг хэрэглээний шинэ түвшин",
    description:
      "JETOUR G цуврал ба G700: GAIA архитектур, хосолсон хөдөлгүүр, бартаат замын тансаг зэрэглэлийн SUV.",
  },
  hero: {
    video: "/series/g/hero.mp4",
    poster: "/series/g/hero-poster.webp",
    slogan: {
      src: "/series/g/slogan.webp",
      mobile: "/series/g/slogan-m.webp",
      alt: "Go Forward to Greatness",
      width: 1524,
      height: 80,
    },
  },
  tribute: {
    title: "Анхдагч бүрт зориулав",
    lines: [
      "Агуу байдал гэдэг бусдын зүрхэлдэггүй замаар алхах явдал",
      "Тэд байгальтай бус, өөрийн хязгаартай өрсөлддөг",
      "Үл мэдэгдэхийг зоригтой нээж, дотроо тайван байдаг",
      "Сорилтыг угтаж, хязгаараа тэлсээр",
    ],
    images: [
      "/series/g/tribute-1.webp",
      "/series/g/tribute-2.webp",
      "/series/g/tribute-3.webp",
      "/series/g/tribute-4.webp",
    ],
  },
  statement: {
    src: "/series/g/statement.webp",
    mobile: "/series/g/statement-m.webp",
    title: "Бартаат замын тансаг хэрэглээний шинэ түвшин",
    pairs: [
      { label: "Хэрэглэгчийн мэдрэмж", value: "Сорилт · Тансаг байдал · Тайван төлөв" },
      { label: "Үндсэн давуу тал", value: "Бүх төрлийн зам · Дээд зэрэглэл · Дэвшилтэт технологи" },
    ],
    align: "start",
  },
  architecture: {
    src: "/series/g/arch.webp",
    mobile: "/series/g/arch-m.webp",
    logo: { src: "/series/g/gaia.webp", width: 346, height: 76 },
    title: "Архитектур",
    sub: "Механик гүйцэтгэл ба хосолсон хөдөлгүүрийн ухаалаг удирдлагын төгс нэгдэл",
    modelId: "g700",
  },
  cards: {
    title: "Илүү нөөцтэй технологи, хязгаараас давсан гүйцэтгэл",
    align: "start",
    slides: [
      { src: "/series/g/card-offroad.webp", mobile: "/series/g/card-offroad-m.webp", title: "Бартаат зам", text: "Замаа өөрөө зурна" },
      { src: "/series/g/card-premium.webp", mobile: "/series/g/card-premium-m.webp", title: "Тансаг зэрэглэл", text: "Тансаг мэдрэмжээр жолоод" },
      { src: "/series/g/card-intelligent.webp", mobile: "/series/g/card-intelligent-m.webp", title: "Ухаалаг", text: "Хялбар, тайван жолоодлого" },
      { src: "/series/g/card-value.webp", mobile: "/series/g/card-value-m.webp", title: "Үнэ цэнэ", text: "Хүссэн замаараа аял" },
    ],
  },
  milestones: {
    title: "Түүхэн замнал",
    slides: [
      { src: "/series/g/ms-1.webp", date: "2025.05", text: "JETOUR G700 Такламаканы раллид олон төрөлд түрүүлэв" },
      { src: "/series/g/ms-2.webp", date: "2025.09", text: "JETOUR G700 АНЭУ-ын Бурж Халифа цамхгийг гэрэлтүүлэв" },
      { src: "/series/g/ms-3.webp", date: "2025.10", text: "JETOUR G700 Хятадын Янцзы мөрнийг амжилттай гатлав" },
      { src: "/series/g/ms-4.webp", date: "2025.11", text: "JETOUR G700 Дубайд дэлхийн нээлтээ хийж, премиум бартаат замын SUV-ийн жишгийг шинэчлэв" },
      { src: "/series/g/ms-5.webp", date: "2025.11", text: "JETOUR G700 Катарт худалдаанд гарав" },
      { src: "/series/g/ms-6.webp", date: "2026.03", text: "JETOUR G700 Эквадорт худалдаанд гарав" },
      { src: "/series/g/ms-7.webp", date: "2026.04", text: "JETOUR G700 АНУ-ын Моабын бартаат замын раллид анх оролцов" },
      { src: "/series/g/ms-8.webp", date: "2026.05", text: "JETOUR G700 Панамд худалдаанд гарав" },
      { src: "/series/g/ms-9.webp", date: "2026.05", text: "JETOUR G700 Мексикт худалдаанд гарч, Латин Америкийн премиум бартаат замын зах зээлд тэлэв" },
    ],
  },
  outro: { src: "/series/g/tribute-3.webp" },
};

export const SERIES: Record<Series["id"], Series> = { t: T, g: G };

export function getSeries(id: string): Series | null {
  return id === "t" || id === "g" ? SERIES[id] : null;
}
