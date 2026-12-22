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

const PRIMARY_BRANCH = BRANCHES.find((b) => b.isPrimary) ?? BRANCHES[0];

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
