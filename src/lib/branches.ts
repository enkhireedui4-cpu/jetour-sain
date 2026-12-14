export type Branch = {
  id: string;
  name: string;
  nameEn: string;
  type: "showroom" | "service" | "parts" | "all-in-one";
  address: string;
  addressShort: string;
  category: string;
  landmark?: string;
  phone1: string;
  phone1Href: string;
  phone2?: string;
  phone2Href?: string;
  email: string;
  hoursWeekday: string;
  hoursSaturday: string;
  hoursSunday: string;
  mapQuery: string;
  geo?: { lat: number; lng: number };
  placeCid?: string;
  mapShareLink?: string;
  mapLabel: string;
  services: string[];
  city: string;
  isPrimary: boolean;
};

function mapUrls(
  query: string,
  geo?: { lat: number; lng: number },
  placeCid?: string,
) {
  const q = encodeURIComponent(query);
  const point = geo ? `${geo.lat},${geo.lng}` : q;
  const generated = placeCid
    ? `https://www.google.com/maps?cid=${placeCid}`
    : `https://www.google.com/maps/search/?api=1&query=${point}`;
  return {
    mapEmbed: `https://www.google.com/maps?q=${point}&output=embed`,
    mapLink: generated,
  };
}

export function branchMap(b: Branch) {
  const urls = mapUrls(b.mapQuery, b.geo, b.placeCid);
  return {
    ...urls,
    mapCanonical: urls.mapLink,
    mapLink: b.mapShareLink ?? urls.mapLink,
  };
}

export const BRANCHES: Branch[] = [
  {
    id: "showroom-chingeltei",
    name: "JETOUR Шоурум",
    nameEn: "JETOUR Showroom",
    type: "all-in-one",
    category: "Борлуулалт · Тест драйв · Зөвлөгөө",
    address:
      "Чингэлтэй дүүрэг, 5-р хороо, Хуучнаар ХИД-1, C1 ТВ-ийн байр, Holiday Inn зочид буудлын урд",
    addressShort: "Чингэлтэй дүүрэг, Holiday Inn-ийн урд",
    landmark: "Holiday Inn зочид буудлын урд",
    phone1: "7010-8855",
    phone1Href: "tel:70108855",
    email: "marketing2@esain.mn",
    hoursWeekday: "10:30 – 19:30",
    hoursSaturday: "13:00 – 18:00",
    hoursSunday: "Амарна",
    mapQuery: "Sain Motors-Сайн Моторс-Jetour, Улаанбаатар",
    geo: { lat: 47.9210074, lng: 106.9015123 },
    placeCid: "16164080384796614770",
    mapLabel: "Байршил харах",
    services: [
      "Шинэ автомашины борлуулалт",
      "Тест драйв",
      "Банкны санхүүжилт, зээлийн зөвлөгөө",
      "Загвар, тоноглолын зөвлөгөө",
    ],
    city: "Улаанбаатар",
    isPrimary: true,
  },
  {
    id: "service-center-tec4",
    name: "JETOUR Албан ёсны баталгаат сервис төв",
    nameEn: "JETOUR Authorized Service Center",
    type: "service",
    category: "Засвар үйлчилгээ · Баталгаа · Техникийн зөвлөгөө",
    address:
      "Хан-Уул дүүрэг, ТЭЦ-4-ийн баруун хойно, Sandvik Customer Service Center-ийн ард",
    addressShort: "Хан-Уул дүүрэг, ТЭЦ-4-ийн баруун хойно",
    landmark: "Sandvik Customer Service Center-ийн ард",
    phone1: "7010-8855",
    phone1Href: "tel:70108855",
    email: "marketing2@esain.mn",
    hoursWeekday: "09:00 – 18:00",
    hoursSaturday: "10:00 – 15:00",
    hoursSunday: "Амарна",
    mapQuery: "Sandvik custom service center, Улаанбаатар",
    geo: { lat: 47.897841, lng: 106.796819 },
    mapShareLink: "https://maps.app.goo.gl/rUZwthMCfSeAVWZZ9",
    mapLabel: "Google Maps дээр харах",
    services: [
      "Баталгаат засвар үйлчилгээ",
      "Тогтмол үзлэг, тос сэлбэлт",
      "JETOUR оригинал сэлбэг",
      "Оношилгоо",
    ],
    city: "Улаанбаатар",
    isPrimary: false,
  },
];

export const SHOWROOM_BRANCH = BRANCHES.find((b) => b.isPrimary) ?? BRANCHES[0];

export const SERVICE_BRANCH = BRANCHES.find((b) => b.type === "service");

export const PRIMARY_BRANCH = BRANCHES.find((b) => b.isPrimary) ?? BRANCHES[0];

export const CONTACT = {
  phone1: PRIMARY_BRANCH.phone1,
  phone2: PRIMARY_BRANCH.phone2 ?? PRIMARY_BRANCH.phone1,
  phone1Href: PRIMARY_BRANCH.phone1Href,
  phone2Href: PRIMARY_BRANCH.phone2Href ?? PRIMARY_BRANCH.phone1Href,
  email: PRIMARY_BRANCH.email,
  address: PRIMARY_BRANCH.address,
  addressShort: PRIMARY_BRANCH.addressShort,
  hoursWeekday: `Даваа – Баасан: ${PRIMARY_BRANCH.hoursWeekday}`,
  hoursSaturday: `Бямба: ${PRIMARY_BRANCH.hoursSaturday}`,
  hoursSunday: `Ням: ${PRIMARY_BRANCH.hoursSunday}`,
  facebook: "https://www.facebook.com/Sainmotors.mn",
  instagram: "https://www.instagram.com/sainmotors.mn/",
  youtube: "https://www.youtube.com/@SainMotorsLLC",
  messenger: "https://m.me/Sainmotors.mn",
  googleMap: branchMap(PRIMARY_BRANCH).mapLink,
  serviceAddress: SERVICE_BRANCH?.address,
  serviceAddressShort: SERVICE_BRANCH?.addressShort,
  serviceMap: SERVICE_BRANCH ? branchMap(SERVICE_BRANCH).mapLink : undefined,
  brand: "SAIN MOTORS",
  brandFullName: "Сайн Моторс ХХК",
  brandRole: "Албан ёсны дистрибьютор",
  brandSince: "2023",
};

export const SHOWROOM_HOURS = [
  { day: "Даваа – Баасан", hours: PRIMARY_BRANCH.hoursWeekday },
  { day: "Бямба гараг", hours: PRIMARY_BRANCH.hoursSaturday },
  { day: "Ням гараг", hours: PRIMARY_BRANCH.hoursSunday },
];

export type NewsArticle = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  dateIso: string;
  image: string;
  tag: string;
  type: "Шинэ загвар" | "Брэндийн мэдээ" | "Үйлчилгээ" | "Үйл явдал";
  accent: "electric" | "deep";
};

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    slug: "jetour-t2-phev-mongolia-launch",
    title: "JETOUR T2 PHEV — Тун удахгүй Монголд",
    excerpt:
      "Сайн Моторс ХХК Jetour брэндийн шинээр худалдаанд гарах T2 PHEV загварыг танилцуулж байна. 1000+ км аяллын зай, 700мм усанд орох чадвар.",
    content:
      "Сайн Моторс ХХК JETOUR T2 PHEV загварыг танилцуулж байна. Залгаж цэнэглэдэг хосолсон хөдөлгүүртэй SUV.\n\nТус загварын танилцуулгад цахилгаанаар 100 км, нийт аяллын зай 1000+ км гэж дурдсан. Ус гатлах чадвар 700 мм, газраас тэнхлэг хүртэлх зай 220 мм.\n\nТоноглол, үзүүлэлт болон бэлэн болох хугацааг борлуулалтын багаас лавлаарай: 7277-8855, 8910-0274.",
    date: "2026.06.20",
    dateIso: "2026-06-20",
    image: "/jetour-cars/724894424_1972867063376374_6712646349117792876_n.webp",
    tag: "Шинэ",
    type: "Шинэ загвар",
    accent: "electric",
  },
  {
    slug: "jetour-g700-paula-scher-design",
    title: "Paula Scher-ийн мастер загвар JETOUR G700",
    excerpt:
      "Дэлхийн нэрт дизайнер Paula Scher JETOUR G700 төслийн Дизайны Зөвлөхөөр нэгдэв. \"Энэ бол миний ажиллаж буй анхны автомашин.\"",
    content:
      "Бид дэлхийн нэрт дизайнер Paula Scher-тай хамтран ажиллаж байгаагаа албан ёсоор зарлаж байгаадаа туйлын баяртай байна. Тэрээр JETOUR G700 төслийн Дизайны Зөвлөхөөр бидэнтэй нэгдэж байна.\n\n\"Энэ бол миний ажиллаж буй анхны автомашин\" хэмээн тэрээр онцолсон бөгөөд баг хамт олон маань энэхүү төсөлдөө үнэхээр дуртай байгаагаа хуваалцжээ.\n\nG700 нь JETOUR-ын тэргүүлэх их буудлын SUV. PHEV хосолсон систем, Nappa арьсан салон, агаарын дөрвөн салхивч — люкс тав тухатай.",
    date: "2026.05.10",
    dateIso: "2026-05-10",
    image: "/jetour-cars/712583730_921064490993111_3963637079716035790_n.jpg",
    tag: "Брэнд",
    type: "Брэндийн мэдээ",
    accent: "deep",
  },
  {
    slug: "4s-service-center-opening",
    title: "4S стандарт үйлчилгээний төв — нээгдлээ",
    excerpt:
      "Сайн Моторс 4S стандартын үйлчилгээний төвөөр ажиллаж эхэллээ. Оригинал сэлбэг, мэргэжлийн засвар, баталгаат үйлчилгээ — нэг дор.",
    content:
      "Сайн Моторс 4S стандартын үйлчилгээний төвөөр ажиллаж эхэллээ. 4S стандарт нь Sales (борлуулалт), Spare parts (сэлбэг), Service (үйлчилгээ), Survey (санал хүсэлт) гэсэн дөрвөн үндсэн бүрэлдэхүүнийг нэг дор багтаасан автомашин үйлчилгээний дээд хэмжүүр юм.\n\nБид JETOUR оригинал сэлбэгийн бүрэн нөөцтэй. Мэргэжлийн механикчид, тоног төхөөрөмж — таны машинд тав тухтай, найдвартай үйлчилгээ үзүүлнэ.\n\nХаяг: Чингэлтэй дүүрэг, Holiday Inn-ийн урд. Утас: 7277-8855.",
    date: "2026.04.15",
    dateIso: "2026-04-15",
    image: "/jetour-cars/714204588_921061650993395_1098145828660312850_n.jpg",
    tag: "Үйлчилгээ",
    type: "Үйлчилгээ",
    accent: "electric",
  },
  {
    slug: "jetour-mongolia-test-drive-event",
    title: "Mega Test Drive өдөрлөг — Тун удахгүй",
    excerpt:
      "Бүх JETOUR загвар үнэгүй турших боломжтой өдөрлөг. Бямба гарагт Showroom-д тантай уулзахыг хүлээж байна.",
    content:
      "Сайн Моторс ХХК Mega Test Drive өдөрлөг зохион байгуулна. Бүх JETOUR загварыг үнэгүй туршиж, өөрөө жолоодон үзэх боломжтой.\n\nБямба гарагт JETOUR Showroom-д (Чингэлтэй, Holiday Inn-ийн урд) 10:00 – 18:00 цагийн хооронд.\n\nГэр бүл, найзуудаараа ирж туршиж үзээрэй. Мэргэжлийн зөвлөгөө үнэгүй.\n\nБүртгэл: 7277-8855, 8910-0274.",
    date: "2026.03.28",
    dateIso: "2026-03-28",
    image: "/jetour-cars/0de60c67e26e.webp",
    tag: "Үйл явдал",
    type: "Үйл явдал",
    accent: "deep",
  },
];
