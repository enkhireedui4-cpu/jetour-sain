import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { loadEditor } from "@/lib/admin-editor";
import { contentKind, modelPayload, newsPayload, offerPayload, recordId } from "@/lib/admin-content-fields";
import { ImagePreview } from "../../../_ui/image-field";
import ReviewActions from "./review-actions";
import { parseDetailsJson } from "@/lib/cms";
import { modelHeroImage } from "@/lib/model-media";
import { requireAdminPage } from "@/lib/admin-guard";

const formatDate = new Intl.DateTimeFormat("mn-MN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });

function summary(kind: "models" | "news" | "offers", value: unknown) {
  switch (kind) {
    case "models": {
      const model = modelPayload.parse(value);
      const details = parseDetailsJson(model.detailsJson);
      return {
        title: model.name,
        image: details.heroSlides?.[0] || (details.heroImageHidden ? "" : modelHeroImage(details, model.heroImage)),
        phoneImage: details.heroSlides?.length ? details.heroSlidesMobile?.[0] : details.heroImageMobile,
        text: model.description,
        detail: model.startingPrice || model.price, visible: model.published, url: null,
      };
    }
    case "news": {
      const article = newsPayload.parse(value);
      return { title: article.title, image: article.image, text: article.content, detail: article.date,
        visible: article.published, url: `/news/${article.slug}` };
    }
    case "offers": {
      const offer = offerPayload.parse(value);
      return { title: offer.title, image: offer.poster, text: offer.desc, detail: offer.price, visible: offer.published, url: null };
    }
  }
}

export default async function ContentReview({ params }: { params: Promise<{ kind: string; id: string }> }) {
  await requireAdminPage();
  const route = await params;
  const kind = contentKind.safeParse(route.kind);
  const id = recordId.safeParse(route.id);
  if (!kind.success || !id.success) notFound();
  const [work, history] = await Promise.all([
    loadEditor(db, kind.data, id.data),
    db.adminRevision.findMany({
      where: { kind: kind.data, recordId: id.data }, take: 20, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
  ]);
  const { live, draft } = work;
  if (!live && !draft) notFound();
  const stale = Boolean(draft) && (draft?.baseUpdatedAt?.getTime() ?? null) !== (live?.updatedAt.getTime() ?? null);
  const preview = summary(kind.data, draft ? JSON.parse(draft.payloadJson) : live);
  const publicUrl = kind.data === "models" ? `/models/${id.data}`
    : kind.data === "offers" ? `/special-offers/${id.data}` : preview.url;
  return (
    <section className="workspace-review">
      <header className="workspace-heading">
        <div>
          <p className="workspace-muted">{draft ? "Ноорог" : "Одоогийн хувилбар"}</p>
          <h1>{preview.title}</h1>
        </div>
        <Link className="workspace-button" href={`/admin/${kind.data}/${id.data}`}>Үргэлжлүүлж засах</Link>
      </header>
      {stale && <p role="alert" className="workspace-error">Сайт дээрх мэдээлэл ноорог хадгалснаас хойш өөрчлөгдсөн байна. Энэ нооргийг цуцлаад хамгийн сүүлийн хувилбараас дахин эхэлнэ үү.</p>}
      <section className="workspace-panel">
        <h2>Урьдчилж харах</h2>
        <p className="workspace-muted">{preview.visible ? "Нийтэлсний дараа сайтад харагдана." : "Өөрчлөлтийг хэрэгжүүлсний дараа сайтаас нуугдана."}</p>
        {preview.detail && <p className="workspace-price">{preview.detail}</p>}
        <ImagePreview url={preview.image} mobileUrl={"phoneImage" in preview ? preview.phoneImage : undefined}
          label="Харагдах зураг" alt={preview.title} />
        {preview.text && <p className="workspace-preview-text">{preview.text}</p>}
        {!draft && preview.visible && publicUrl && <a className="workspace-button" href={publicUrl} target="_blank" rel="noreferrer">Сайт дээр үзэх</a>}
      </section>
      <ReviewActions kind={kind.data} id={id.data} version={draft?.version} stale={stale} publishVisible={preview.visible}
        revisions={history.map((item) => ({
          id: item.id, title: summary(kind.data, JSON.parse(item.payloadJson)).title,
          action: item.action, date: formatDate.format(item.createdAt), actor: item.actor,
        }))} />
    </section>
  );
}
