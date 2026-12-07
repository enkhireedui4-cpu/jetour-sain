import type { MetadataRoute } from "next";
import { getAllNews, getAllCarModels, getAllPromotions } from "@/lib/cms";

// Layout-тай ижил домэйн ашиглана (NEXT_PUBLIC_SITE_URL → fallback jetour.mn)
const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://jetour.mn").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const [news, models, offers] = await Promise.all([
    getAllNews(),
    getAllCarModels(),
    getAllPromotions(),
  ]);

  // Статик хуудаснууд
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/models`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/special-offers`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    // Нэгдсэн лийд маягт — сайтын гол хөрвөлтийн хуудас (/test-drive-ыг сольсон)
    { url: `${baseUrl}/info-request`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/fleet`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/owners`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    /* `/owners/warranty`-г ЭНД НЭМЭХГҮЙ. Тэр хаяг нь `permanentRedirect`-ээр
       `/owners` руу 308 буцаадаг (агуулга нэгтгэгдсэн). Sitemap-д зөвхөн
       canonical, индекслэгдэх хаяг байх ёстой — redirect бичвэл Search Console
       «Page with redirect» гэж тэмдэглэж, sitemap-ийн эрүүл мэнд буурна. */
    { url: `${baseUrl}/brand`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    // Шоурум/үйлчилгээний төвийн хаяг — орон нутгийн хайлтын гол буух хуудас
    { url: `${baseUrl}/dealer`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/news`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  // Загварын хуудаснууд
  const modelPages: MetadataRoute.Sitemap = models
    .filter((m) => m.status === "available")
    .map((m) => ({
      url: `${baseUrl}/models/${m.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    }));

  // Тусгай саналын хуудаснууд
  const offerPages: MetadataRoute.Sitemap = offers.map((o) => ({
    url: `${baseUrl}/special-offers/${o.id}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  // Мэдээний хуудаснууд
  const newsPages: MetadataRoute.Sitemap = news.map((a) => {
    const lastModified = new Date(a.dateIso);
    return {
      url: `${baseUrl}/news/${a.slug}`,
      ...(Number.isFinite(lastModified.getTime()) ? { lastModified } : {}),
      changeFrequency: "yearly",
      priority: 0.6,
    };
  });

  return [...staticPages, ...modelPages, ...offerPages, ...newsPages];
}
