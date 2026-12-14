"use client";

import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileText,
  ArrowUpRight,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CONTACT } from "@/lib/jetour-data";
import type { CmsCarModel, ShowcaseSlide, VehicleVariant } from "@/lib/cms";
import { Gallery } from "@/components/jetour/gallery";
import { FeatureSlider, type FeatureItem } from "@/components/jetour/feature-slider";
import { colorTone, swatchGradient, SWATCH_INSET } from "@/lib/color-studio";
import { useDragSwipe } from "@/hooks/use-drag";
import { cyclicOffset, slideJumped } from "@/lib/slider";
import { useIsHydrated } from "@/hooks/use-is-hydrated";
import { BLUR_DATA_URL } from "@/lib/image";
import { EnhancedLeadForm } from "@/components/jetour/enhanced-lead-form";
import { Navbar } from "@/components/jetour/navbar";
import { Footer } from "@/components/jetour/contact";
import { CinematicSlider, type CinematicSlide } from "@/components/jetour/cinematic-slider";
import { ModelVideoHero } from "@/components/jetour/model-video-hero";
import { InteriorStory } from "@/components/jetour/interior-story";
import { PremiumFeatures } from "@/components/jetour/premium-features";
import { Spin360 } from "@/components/jetour/spin-360";
import { modelInteriorPano } from "@/lib/model-interior";
import { modelSpin } from "@/lib/model-spin";
import { SelectedPaintImage } from "@/components/jetour/selected-paint-image";
import { ModelSections } from "@/components/jetour/model-sections";
import { FilmStage, VideoSources } from "@/components/jetour/film-stage";
import { modelExteriorImages, modelHeroImage, modelHero } from "@/lib/model-media";

export default function ModelDetailClient({ model, children }: { model: CmsCarModel; children?: ReactNode }) {
  return <ModelDetailContent model={model}>{children}</ModelDetailContent>;
}

function ModelDetailContent({ model, children }: { model: CmsCarModel; children?: ReactNode }) {
  const d = model.details;
  const spin = modelSpin(model.id, d.spin360);
  const cabin = modelInteriorPano(model.id);
  const hasShowroom = Boolean(spin && cabin);
  const viewerId = model.id === "t1" || model.id === "t2-phev" ? "colors" : "configurator";
  const colorImages = hasShowroom ? [] : (d.colorImages ?? []);
  const [colorIdx, setColorIdx] = useState(0);
  const activeColor = colorImages[colorIdx];
  const studioTone = colorTone(activeColor?.hex);

  const variants = d.variants ?? [];
  const firstAvailable = variants.findIndex((v) => (v.status ?? "available") === "available");
  const [variantIdx, setVariantIdx] = useState(firstAvailable === -1 ? 0 : firstAvailable);
  const activeVariant = variants[variantIdx];
  const showcase = d.showcase;
  const heroImg = modelHeroImage(d, model.heroImage);
  const specsImg = d.specsImage ?? heroImg;
  const heroSlides = d.heroSlides ?? [];
  const heroSlidesMobile = d.heroSlidesMobile ?? [];
  const heroMobileFill = d.heroMobileAspect === "fill";
  const videoHero = modelHero(model.id);
  const heroCinematicSlides: CinematicSlide[] = useMemo(
    () => heroSlides.map((image, i) => ({ image, imageMobile: heroSlidesMobile[i] })),
    [heroSlides, heroSlidesMobile]
  );
  const exteriorImgs = modelExteriorImages(d, model.exteriorImages);
  const techHi = d.techHighlights ?? [];
  const safetyHi = d.safetyHighlights ?? [];
  const qualityHi = d.qualityHighlights ?? [];
  const interiorHi = d.interiorHighlights ?? [];
  const techHighlightRows = d.technologyHighlights ?? [];
  const t1Phev = model.id === "t1-phev";
  const sectionLayouts = t1Phev ? { comfort: "overlay" } as const : undefined;
  const extraSections = (d.sections ?? []).map((section) => {
    if (!t1Phev || section.id !== "comfort") return section;
    return {
      ...section,
      items: section.items.map((item) => ({
        ...item,
        imageMobile: item.imageMobile ?? (
          /^\/models\/t1-phev\/comfort\/wide\/0[1-3]\.webp$/.test(item.image)
            ? item.image.replace("/wide/", "/tall/")
            : undefined
        ),
      })),
    };
  });
  const afterExteriorAll = extraSections.filter((s) => s.slot === "after-exterior");
  const exteriorCut = afterExteriorAll.findIndex((s) => s.id === "exterior") + 1;
  const exteriorSections = afterExteriorAll.slice(0, exteriorCut);
  const afterExterior = afterExteriorAll.slice(exteriorCut);
  const afterInterior = extraSections.filter((s) => s.slot === "after-interior");

  const primarySpecs = (
    [
      { label: "Хөдөлгүүр", value: model.specs.engine },
      {
        label: /PHEV/i.test(model.specs.fuel) ? "Хосолсон системийн чадал" : "Хөдөлгүүрийн чадал",
        value: model.specs.power,
      },
      { label: "Дээд зүтгэх хүч", value: model.specs.torque },
      { label: "Хурдны хайрцаг", value: model.specs.transmission },
      { label: "Хөтлөгч тэнхлэг", value: model.specs.drivetrain },
      { label: "Суудлын тоо", value: model.specs.seats },
      { label: "Газраас тэнхлэг хүртэлх зай (мм)", value: model.specs.groundClearance },
      { label: "Шатахууны төрөл", value: model.specs.fuel },
    ] as { label: string; value?: string }[]
  ).filter((r): r is { label: string; value: string } => Boolean(r.value?.trim()));

  const compactPicker = d.colorPickerCompact === true;
  const studioPro = d.colorStudioPro === true;

  const colorPickerNode = (
    <div className="color-hall__picker" role="group" aria-label="Биеийн өнгө сонгох">
      {colorImages.map((c, i) => (
        <button
          key={c.name}
          type="button"
          onClick={() => setColorIdx(i)}
          title={c.name}
          aria-label={c.name}
          aria-pressed={colorIdx === i}
          className="color-hall__swatch"
          style={
            compactPicker
              ? {
                  background: c.hex,
                  ...(colorIdx === i
                    ? {
                        boxShadow:
                          "inset 0 0 0 1.5px rgba(255,255,255,0.85), 0 0 0 2px #17181B",
                      }
                    : {}),
                }
              : {
                  background: swatchGradient(c.hex),
                  ...(colorIdx === i
                    ? {
                        borderColor: "#17181B",
                        transform: "scale(1.06)",
                        boxShadow: `${SWATCH_INSET}, 0 0 0 4px rgba(23,24,27,0.06), 0 2px 6px rgba(23,24,27,0.10)`,
                      }
                    : {}),
                }
          }
        />
      ))}
    </div>
  );

  const colorNameNode = (
    <p
      key={`sel-${activeColor?.name}`}
      className={
        compactPicker
          ? "color-hall__name color-hall__name--under"
          : "color-hall__name lg:hidden mt-3 text-center sm:text-left"
      }
    >
      {activeColor?.name}
    </p>
  );

  const colorLiveRegion =
    colorImages.length > 0 ? (
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {activeColor ? `Сонгосон өнгө: ${activeColor.name}` : ""}
      </p>
    ) : null;

  const preOrder = d.preOrder === true;
  const ctaLabel = preOrder ? "Урьдчилсан захиалга" : "Тест драйв захиалах";

  const featureItems: FeatureItem[] = [...techHi, ...safetyHi, ...qualityHi].filter(
    (h): h is FeatureItem => Boolean(h?.image && h?.title)
  );

  return (
    <div
      data-model={model.id}
      className="min-h-screen bg-white text-[#17181B]"
    >
      <Navbar />

      <main id="main-content">
      <div className="h-16" />

      {videoHero ? (
        <ModelVideoHero model={model} hero={videoHero} />
      ) : heroSlides.length > 0 ? (
        <div className="vhero">
          <section
            className={`vhero__stage relative overflow-hidden bg-[#17181B] aspect-[9/16] lg:aspect-auto lg:h-[calc(100svh-4rem)] lg:min-h-[520px]${
              heroMobileFill ? " vhero__stage--fill" : ""
            }`}
            style={
              {
                "--vhero-ar": heroMobileFill
                  ? "9 / 16"
                  : heroSlidesMobile.length
                  ? (d.heroMobileAspect ?? "9 / 16")
                  : "3 / 2",
              } as React.CSSProperties
            }
          >
            <CinematicSlider slides={heroCinematicSlides} alt={model.name} priority />
            <h1 className="sr-only">{model.name}</h1>

            {d.heroMobileText !== false && (
              <div className="vhero__overlay lg:hidden">
                <p className="vhero__name">{model.name}</p>
                <p className="vhero__tagline">{model.tagline}</p>
              </div>
            )}

          </section>
        </div>
      ) : (
        <section className="relative h-[calc(100svh-4rem)] min-h-[520px] overflow-hidden bg-[#17181B]">
          {d.heroImageMobile && (
            <Image
              src={d.heroImageMobile}
              alt={model.name}
              fill
              sizes="(min-width: 1024px) 1px, 100vw"
              priority
              placeholder="blur"
              blurDataURL={BLUR_DATA_URL}
              className="lg:hidden object-cover"
              style={
                d.heroZoom === false ? undefined : { transform: "scale(1.12) translateY(-5%)" }
              }
            />
          )}
          {heroImg && !d.heroImageHidden && <Image
            src={heroImg}
            alt={model.name}
            fill
            sizes={d.heroImageMobile ? "(min-width: 1024px) 100vw, 1px" : "100vw"}
            priority
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            className={`${d.heroImageMobile ? "hidden lg:block " : ""}${
              d.heroCover ? "object-cover" : "object-contain"
            }`}
            style={
              d.heroCover && d.heroZoom !== false
                ? { transform: "scale(1.10) translateY(-2.5%)" }
                : undefined
            }
          />}
          <div className="vhero-s__scrim absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />

          <div className="vhero-s__glow" aria-hidden />

          <div className="vhero-s__lede relative z-10 h-full flex items-end pb-14 px-6">
            <div style={{ width: "min(1280px, 94vw)", margin: "0 auto" }}>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                <h1
                  className="vhero-s__title type-h1 text-white mb-7"
                  style={{ textShadow: "0 4px 24px rgba(0,0,0,0.5)" }}
                >
                  {model.name}
                </h1>
                <div className="vhero-s__cta flex flex-wrap items-center gap-2.5">
                  <a
                    href="#request-info"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 sm:px-6 rounded-lg bg-white text-[#17181B] text-sm sm:text-[0.9375rem] font-bold tracking-tight transition-colors duration-200 hover:bg-[#E20A17] hover:text-white active:bg-[#C00813] active:text-white"
                  >
                    Хүсэлт илгээх
                  </a>
                  <a
                    href="#specs"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 sm:px-6 rounded-lg border border-white/55 text-white text-sm sm:text-[0.9375rem] font-semibold tracking-tight transition-colors duration-200 hover:bg-white/12 hover:border-white active:bg-white/20"
                  >
                    Үнийн жагсаалт
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      )}

      {variants.length > 0 && (
        <section id="variants" className="bg-white section-pad-sm border-b border-[#E7E7EA] scroll-mt-16">
          <div className="container-page">
            <h2 className="type-h2 uppercase text-[#17181B] mb-8">Өөрт тохирохоо сонгоно уу</h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
              {variants.map((v, i) => {
                const active = i === variantIdx;
                const coming = (v.status ?? "available") === "coming-soon";
                return (
                  <button
                    key={v.id}
                    onClick={() => setVariantIdx(i)}
                    aria-pressed={active}
                    className={`text-left rounded-2xl border p-5 transition-colors ${
                      active ? "border-[#17181B] bg-[#F5F5F6]" : "border-[#E7E7EA] hover:border-[#17181B]/40"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span
                        className={`text-xs font-bold tracking-[0.12em] uppercase ${
                          active ? "text-[#E20A17]" : "text-[#666C77]"
                        }`}
                      >
                        {v.powertrain}
                      </span>
                      {coming && (
                        <span className="text-[0.55rem] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#E20A17] text-white">
                          Тун удахгүй
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-lg text-[#17181B] leading-tight">{v.name}</p>
                    <p className="type-small mt-1">
                      {v.startingPrice ? `${v.startingPrice}-с эхлэн` : v.priceNote ?? "—"}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeVariant?.tagline && (
              <p className="type-lead max-w-2xl mb-10">{activeVariant.tagline}</p>
            )}

            {variants.length >= 2 && (
              <div className="overflow-x-auto rounded-2xl border border-[#E7E7EA]">
                <table className="w-full text-sm min-w-[520px]">
                  <thead>
                    <tr className="border-b border-[#E7E7EA] bg-[#FAFAFB]">
                      <th className="text-left font-bold text-[#17181B] px-5 py-4">Үзүүлэлт</th>
                      {variants.map((v) => (
                        <th key={v.id} className="text-left px-5 py-4">
                          <span className="block font-bold text-[#17181B]">{v.powertrain}</span>
                          <span className="block text-xs font-normal text-[#666C77]">{v.name}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {([
                      { label: "Үнэ", get: (v: VehicleVariant) => v.startingPrice ?? v.priceNote ?? "—" },
                      { label: "Хүчин чадал", get: (v: VehicleVariant) => v.specs?.power ?? "—" },
                      { label: "Эргэлтийн хүч", get: (v: VehicleVariant) => v.specs?.torque ?? "—" },
                      { label: "Хөдөлгүүр", get: (v: VehicleVariant) => v.specs?.engine ?? "—" },
                      { label: "Хурдны хайрцаг", get: (v: VehicleVariant) => v.specs?.transmission ?? "—" },
                      { label: "Хөтлөгч", get: (v: VehicleVariant) => v.specs?.drivetrain ?? "—" },
                    ]).map((row, ri) => (
                      <tr
                        key={row.label}
                        className={`border-b border-[#E7E7EA] last:border-0 ${ri % 2 ? "bg-[#FAFAFB]" : ""}`}
                      >
                        <td className="px-5 py-3.5 text-[#54585F]">{row.label}</td>
                        {variants.map((v) => (
                          <td key={v.id} className="px-5 py-3.5 font-bold text-[#17181B]">
                            {row.get(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {colorLiveRegion}

      {colorImages.length > 0 && d.colorTransparent && (
        <section
          id="colors"
          className={`color-studio${studioPro ? " color-studio--pro" : ""} scroll-mt-16`}
          style={
            {
              background: studioTone.background,
              "--cs-ink": studioTone.ink,
              "--cs-muted": studioTone.muted,
              "--cs-ring": studioTone.ring,
              "--cs-swatch-line": studioTone.swatchLine,
            } as React.CSSProperties
          }
        >
          <div className="color-studio__inner">
            <h2
              className="section-title-lg color-studio__eyebrow"
              style={{ color: studioTone.ink }}
            >
              Өнгөний сонголт
            </h2>

            <div className="color-studio__row">
              {studioPro && model.highlights.length > 0 && (
                <dl className="color-studio__figures">
                  {model.highlights.slice(0, 3).map((h) => (
                    <div key={h.label} className="color-studio__figure">
                      <dt className="color-studio__figure-label">{h.label}</dt>
                      <dd className="color-studio__figure-value">{h.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="color-studio__swatches">
                {colorImages.map((c, i) => (
                  <button
                    key={c.name}
                    onClick={() => setColorIdx(i)}
                    aria-label={c.name}
                    aria-pressed={colorIdx === i}
                    title={c.name}
                    className="color-studio__swatch"
                  >
                    <span
                      className="color-studio__dot"
                      style={{
                        background: c.hex,
                        borderColor: studioTone.swatchLine,
                        outlineColor: colorIdx === i ? studioTone.ring : "transparent",
                      }}
                    />
                    <span
                      className="color-studio__name"
                      style={{ color: colorIdx === i ? studioTone.ink : studioTone.muted }}
                    >
                      {c.name}
                    </span>
                  </button>
                ))}
              </div>

              <div className="color-studio__stage">
                {activeColor && <SelectedPaintImage src={activeColor.image} alt={`${model.name} — ${activeColor.name}`} sizes="100vw" />}
              </div>

              {studioPro && activeColor && (
                <p className="color-studio__vname" aria-hidden>
                  {activeColor.name}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {spin && (
        <section id={viewerId} className="scroll-mt-16">
          <Spin360
            colors={spin.colors}
            alt={model.name}
            heading={spin.title ?? "Гадна төрх"}
            headingEn={spin.titleEn}
            startFrame={spin.startFrame ?? 0}
            className={hasShowroom ? "spin--showroom" : undefined}
            interior={cabin}
            specsHref={primarySpecs.length > 0 ? "#specs" : undefined}
            lockScrollInCabin={hasShowroom}
          />
        </section>
      )}

      {showcase?.exterior?.length ? (
        <section id="exterior" className="scroll-mt-16">
          <ShowcaseSlider
            key={`ext-${model.id}`}
            slides={showcase.exterior}
            alt={model.name}
            title={d.showcaseTitles?.exterior ?? "Гадна үзэмж"}
            subtitle={d.showcaseSubtitles?.exterior}
            editorial
          />
        </section>
      ) : showcase?.exterior || d.exteriorImagesOverride?.length === 0 ? null : (
        <section id="exterior" className="showcase-section bg-white">
          <div className="container-page showcase-head">
            <h2 className="showcase-head__title">Гадна үзэмж</h2>
          </div>
          <div className="container-page">
            <Gallery
              key={`ext-${model.id}`}
              images={exteriorImgs}
              alt={model.name}
            />
          </div>
        </section>
      )}

      {exteriorSections.length > 0 && (
        <ModelSections sections={exteriorSections} alt={model.name} />
      )}

      {d.film?.src && (
        <FilmStage
          src={d.film.src}
          srcMobile={d.film.srcMobile}
          poster={d.film.poster}
          posterMobile={d.film.posterMobile}
          focus={d.film.focus}
          label={d.film.label ?? `${model.name} — бичлэг`}
        />
      )}

      {afterExterior.length > 0 && (
        <ModelSections sections={afterExterior} alt={model.name} sectionLayouts={sectionLayouts} />
      )}

      {d.premiumFeatures?.features?.length ? (
        <PremiumFeatures
          key={`pf-${model.id}`}
          eyebrow={d.premiumFeatures.eyebrow}
          title={d.premiumFeatures.title}
          subtitle={d.premiumFeatures.subtitle}
          features={d.premiumFeatures.features}
        />
      ) : d.interiorStory?.features?.length ? (
        <InteriorStory
          key={`int-story-${model.id}`}
          title={d.interiorStory.title}
          lead={d.interiorStory.lead}
          features={d.interiorStory.features}
        />
      ) : showcase?.interior?.length ? (
        <section
          id="interior"
          className={
            d.interiorEditorial
              ? "scroll-mt-16"
              : "showcase-section showcase-section--bleed bg-[#F5F5F6]"
          }
        >
          <ShowcaseSlider
            key={`int-${model.id}`}
            slides={showcase.interior}
            alt={model.name}
            title={d.showcaseTitles?.interior ?? "Дотор салон"}
            subtitle={d.showcaseSubtitles?.interior}
            editorial={d.interiorEditorial}
          />
        </section>
      ) : showcase?.interior ? null : (
      <section id="interior" className="showcase-section bg-[#F5F5F6]">
        <div className="container-page showcase-head">
          <h2 className="showcase-head__title">Дотор салон</h2>
        </div>
        {interiorHi.length > 0 ? (
          <div className="container-page">
            <MediaHighlights items={interiorHi} />
          </div>
        ) : (
          <div className="container-page grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-white border border-[#E7E7EA]">
              <Image
                src={model.interiorImages[0]}
                alt={`${model.name} — салон`}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-[#54585F] text-base leading-relaxed mb-7 max-w-lg">
                {model.shortDesc}
              </p>
              <div className="space-y-5">
                {model.interiorFeatures.map((f) => (
                  <div key={f.title} className="border-l-2 border-[#E20A17] pl-4">
                    <h3 className="font-bold text-base text-[#17181B] mb-1">{f.title}</h3>
                    <p className="text-sm text-[#54585F] leading-relaxed">{f.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {afterInterior.length > 0 && (
        <ModelSections sections={afterInterior} alt={model.name} sectionLayouts={sectionLayouts} />
      )}

      {d.video?.src && (
        <VideoBlock
          src={d.video.src}
          poster={d.video.poster ?? heroImg}
          title={d.video.title}
          caption={d.video.caption}
        />
      )}

      {colorImages.length > 0 && !d.colorTransparent && (
        <section
          id="colors"
          className={`color-hall${
            d.colorPickerCompact ? " color-hall--compact" : ""
          } scroll-mt-16`}
        >
          {activeColor?.en && !compactPicker && (
            <p className="color-hall__word" aria-hidden>
              {activeColor.en}
            </p>
          )}

          <div className="color-hall__inner">
            {compactPicker && <p className="color-hall__model">{model.name}</p>}
            <h2 className="color-hall__eyebrow">Өнгөний сонголт</h2>
            {!compactPicker && (
              <p key={activeColor.name} className="color-hall__name hidden lg:block">
                {activeColor.name}
              </p>
            )}

            {compactPicker && (
              <>
                {colorPickerNode}
                {colorNameNode}
              </>
            )}

            <div className="color-hall__stage">
              {activeColor && <SelectedPaintImage src={activeColor.image} alt={`${model.name} — ${activeColor.name}`}
                sizes="(max-width: 1360px) 94vw, 1280px" className="rounded-2xl overflow-hidden" />}
            </div>

            {!compactPicker && (
              <>
                {colorPickerNode}
                {colorNameNode}
              </>
            )}
          </div>
        </section>
      )}

      {techHighlightRows.length > 0 ? (
        <PremiumFeatures id="technology" title="Технологи" features={techHighlightRows} />
      ) : (
        featureItems.length > 0 && (
          <FeatureSlider
            key={`hi-${model.id}`}
            items={featureItems}
            alt={model.name}
            heading="Онцлох боломжууд"
          />
        )
      )}

      {primarySpecs.length > 0 && (
        <section id="specs" className="py-10 lg:py-14 bg-white scroll-mt-16 overflow-hidden">
          <div className="container-page">
            <div className="mb-6 lg:mb-8">
              <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-[#696F79] mb-2">
                {model.name}
              </p>
              <h2 className="type-h2 text-[#17181B]">
                Үндсэн техникийн үзүүлэлт
              </h2>
            </div>

            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-6 lg:gap-12 items-center">
              <div className="relative aspect-[2/1] lg:aspect-[16/10] rounded-2xl overflow-hidden bg-[#FAFAFB] border border-[#E7E7EA]">
                {specsImg && <Image
                  src={specsImg}
                  alt={model.name}
                  fill
                  sizes="(max-width: 1024px) 94vw, 46vw"
                  className="object-cover"
                />}
              </div>

              <dl className="spec-grid grid grid-cols-2 gap-x-4 gap-y-0 lg:gap-x-8">
                {primarySpecs.map((s, i) => (
                  <div
                    key={s.label}
                    className={`py-3 lg:py-4 border-[#E7E7EA] ${
                      i > 1 ? "border-t" : ""
                    } ${i % 2 === 1 ? "pl-4 lg:pl-8 border-l" : ""}`}
                  >
                    <dt className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#696F79] leading-tight">
                      {s.label}
                    </dt>
                    <dd className="mt-1.5 font-bold text-[#17181B] text-[clamp(15px,1.35vw,19px)] leading-snug tabular-nums">
                      {s.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {d.specGroups?.length ? (
              <details className="specgrp mt-6 border-t border-[#E7E7EA] pt-4">
                <summary className="specgrp__sum">
                  <span>Дэлгэрэнгүй үзүүлэлт</span>
                  <ChevronDown className="specgrp__chev w-4 h-4" aria-hidden />
                </summary>
                <div className="specgrp__body">
                  {d.specGroups.map((g) => (
                    <section key={g.title} className="specgrp__group">
                      <h3 className="specgrp__title">{g.title}</h3>
                      <dl className="specgrp__rows">
                        {g.rows.map((r) => (
                          <div key={r.label} className="specgrp__row">
                            <dt>{r.label}</dt>
                            <dd>{r.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  ))}
                </div>
              </details>
            ) : null}

            <div className="mt-6 lg:mt-8 pt-5 border-t border-[#E7E7EA] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
              {(model.startingPrice ?? model.price ?? model.priceNote) && (
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#696F79] mb-1.5">
                    Үндсэн үнэ
                  </p>
                  <p className="font-extrabold text-[clamp(22px,2.2vw,30px)] leading-none tracking-tight text-[#17181B] tabular-nums">
                    {model.startingPrice ?? model.price ?? model.priceNote}
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:shrink-0">
                <a
                  href={
                    preOrder
                      ? "#request-info"
                      : `/info-request?type=test-drive&model=${encodeURIComponent(model.name)}`
                  }
                  className="btn-electric-jetour inline-flex items-center justify-center min-h-[46px] px-6 rounded-xl text-sm font-bold whitespace-nowrap"
                >
                  {ctaLabel}
                </a>
                <a
                  href={CONTACT.phone1Href}
                  className="inline-flex items-center justify-center min-h-[46px] px-6 rounded-xl border border-[#D9DADE] text-[#17181B] text-sm font-semibold whitespace-nowrap transition-colors hover:border-[#17181B] hover:bg-[#F5F5F6]"
                >
                  Залгах {CONTACT.phone1}
                </a>
              </div>
            </div>

            {d.brochure && (
              <a
                href={d.brochure}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-4 flex items-center justify-between gap-4 rounded-xl border border-[#E7E7EA] px-5 py-4 transition-colors hover:border-[#17181B] hover:bg-[#FAFAFB]"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="grid place-items-center w-10 h-10 rounded-full border border-[#D9DADE] shrink-0 text-[#54585F] transition-colors group-hover:border-[#17181B] group-hover:text-[#17181B]">
                    <FileText className="w-4 h-4" />
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-[#17181B]">Брошюр</span>
                    <span className="text-[12px] text-[#666C77] truncate">
                      PDF · бүрэн техникийн үзүүлэлт
                    </span>
                  </span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#A9ADB2] shrink-0 transition-colors group-hover:text-[#17181B]" />
              </a>
            )}
          </div>
        </section>
      )}

      {children}

      <section id="request-info" className="section-pad bg-[#F5F5F6] border-t border-[#E7E7EA]">
        <div className="container-page">
          <div className="mx-auto w-full max-w-[720px]">
            {preOrder ? (
              <EnhancedLeadForm
                type="info-request"
                variant="white"
                title="Захиалгын хүсэлт"
                subtitle=""
                modelName={model.name}
                showModelField={false}
                showBranchField={false}
                showDateField={false}
                showTimeField={false}
                showContactMethod={false}
                showEmailField={false}
                showMessageField={false}
                submitLabel="Захиалга илгээх"
              />
            ) : (
              <EnhancedLeadForm
                type="info-request"
                variant="white"
                title="Мэдээлэл авах"
                subtitle="Манай борлуулалтын зөвлөх таны хүсэлтийг хүлээн авч, 24 цагийн дотор тантай холбогдох болно."
                modelName={activeVariant ? `${model.name} (${activeVariant.powertrain})` : model.name}
                showModelField
                showBranchField={false}
                showDateField={false}
                showTimeField={false}
                showContactMethod={false}
                showEmailField={false}
                showMessageField
                submitLabel="Хүсэлт илгээх"
              />
            )}
          </div>
        </div>
      </section>

      </main>

      <Footer />
    </div>
  );
}

function MediaHighlights({ items }: { items: { image: string; title: string; caption: string }[] }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
      {items.map((it, i) => (
        <motion.div
          key={it.title}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
        >
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F5F5F6] border border-[#E7E7EA] mb-4">
            <Image
              src={it.image}
              alt={it.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover"
            />
          </div>
          <h3 className="font-bold text-lg text-[#17181B] mb-1.5">{it.title}</h3>
          <p className="text-[#54585F] text-sm leading-relaxed">{it.caption}</p>
        </motion.div>
      ))}
    </div>
  );
}

function VideoBlock({
  src,
  poster,
  title,
  caption,
}: {
  src: string;
  poster?: string;
  title?: string;
  caption?: string;
}) {
  const reduce = useReducedMotion();
  const hydrated = useIsHydrated();
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [manualStarted, setManualStarted] = useState(false);

  const inView = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;

    const tryPlay = () => {
      if (inView.current && !document.hidden) el.play().catch(() => {});
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        if (entry.isIntersecting) tryPlay();
        else el.pause();
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );

    io.observe(el);
    document.addEventListener("visibilitychange", tryPlay);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", tryPlay);
    };
  }, [reduce]);

  const toggleSound = () => {
    const el = ref.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
    if (!el.muted) el.play().catch(() => {});
  };

  const startManually = () => {
    setManualStarted(true);
    requestAnimationFrame(() => ref.current?.play().catch(() => {}));
  };

  const showPlayButton = hydrated && reduce && !manualStarted;

  return (
    <section id="video" className="bg-[#0E0E10] scroll-mt-16">
      <div className="relative w-full aspect-video overflow-hidden md:aspect-auto md:h-[calc(100svh-4rem)]">
        <video
          key={src}
          ref={ref}
          poster={poster}
          preload="none"
          playsInline
          muted={muted}
          loop
          controls={!muted}
          className="absolute inset-0 w-full h-full object-cover"
        >
          <VideoSources src={src} />
        </video>

        {(title || caption) && (
          <div className="absolute inset-x-0 bottom-0 pointer-events-none">
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="relative px-6 lg:px-10 pb-8 lg:pb-10 max-w-xl">
              {title && (
                <p
                  className="text-white font-bold text-lg lg:text-2xl"
                  style={{ textShadow: "0 2px 14px rgba(0,0,0,0.6)" }}
                >
                  {title}
                </p>
              )}
              {caption && (
                <p
                  className="text-white/80 text-sm lg:text-base mt-1"
                  style={{ textShadow: "0 2px 14px rgba(0,0,0,0.6)" }}
                >
                  {caption}
                </p>
              )}
            </div>
          </div>
        )}

        {!showPlayButton && (
          <button
            onClick={toggleSound}
            aria-label={muted ? "Дуу нээх" : "Дуу хаах"}
            className="absolute top-5 right-5 lg:top-6 lg:right-6 z-10 grid place-items-center w-11 h-11 rounded-full bg-black/35 border border-white/25 backdrop-blur-sm text-white hover:bg-white hover:text-[#17181B] transition-colors"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        )}

        {showPlayButton && (
          <>
            <div className="absolute inset-0 bg-black/35 pointer-events-none" />
            <button
              onClick={startManually}
              aria-label={title ? `${title} — бичлэг тоглуулах` : "Бичлэг тоглуулах"}
              className="absolute inset-0 grid place-items-center group"
            >
              <span className="grid place-items-center w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-white/15 border border-white/50 backdrop-blur-sm text-white transition-all group-hover:bg-white group-hover:text-[#17181B] group-hover:scale-105">
                <Play className="w-7 h-7 lg:w-8 lg:h-8 ml-0.5" />
              </span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function ResponsiveSlideImage({
  src,
  srcMobile,
  alt,
  priority,
  containMobile,
}: {
  src: string;
  srcMobile?: string;
  alt: string;
  priority?: boolean;
  containMobile?: boolean;
}) {
  const common = {
    fill: true as const,
    placeholder: "blur" as const,
    blurDataURL: BLUR_DATA_URL,
  };

  if (!srcMobile) {
    return (
      <Image
        src={src}
        alt={alt}
        {...common}
        sizes="100vw"
        priority={priority}
        className={containMobile ? "object-contain lg:object-cover" : "object-cover"}
      />
    );
  }

  return (
    <>
      <Image
        src={srcMobile}
        alt={alt}
        {...common}
        sizes="(min-width: 1024px) 1px, 100vw"
        priority={priority}
        className="lg:hidden object-cover"
      />
      <Image
        src={src}
        alt={alt}
        {...common}
        sizes="(min-width: 1024px) 100vw, 1px"
        priority={priority}
        className="hidden lg:block object-cover"
      />
    </>
  );
}

function ShowcaseSlider({
  slides,
  alt,
  title,
  subtitle,
  editorial,
}: {
  slides: ShowcaseSlide[];
  alt: string;
  title?: string;
  subtitle?: string;
  editorial?: boolean;
}) {
  const [nav, setNav] = useState({ active: 0, from: 0 });
  const { active, from } = nav;
  const [paused, setPaused] = useState(false);

  const step = useCallback(
    (dir: 1 | -1) =>
      setNav((s) => ({
        active: (s.active + dir + slides.length) % slides.length,
        from: s.active,
      })),
    [slides.length]
  );
  const goTo = useCallback((i: number) => setNav((s) => ({ active: i, from: s.active })), []);
  const next = useCallback(() => step(1), [step]);
  const prev = () => step(-1);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const t = setInterval(next, 5000);
    return () => clearInterval(t);
  }, [next, paused, slides.length, active]);

  const [dragDx, setDragDx] = useState(0);
  const dragging = dragDx !== 0;

  const swipe = useDragSwipe({
    onNext: next,
    onPrev: prev,
    threshold: 60,
    onStart: () => setPaused(true),
    onEnd: () => setPaused(false),
    onMove: setDragDx,
  });

  const hasMobile = slides.some((s) => s.imageMobile);

  if (editorial) {
    const cur = slides[active];
    return (
      <div
        className="ex-showcase"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {title && (
          <div className="ex-showcase__label">
            <h2 className="ex-showcase__label-mn">{title}</h2>
            {subtitle && <p className="ex-showcase__label-sub">{subtitle}</p>}
          </div>
        )}

        <div
          className={`ex-showcase__stage ${
            hasMobile ? "ex-showcase__stage--tall" : ""
          } ${slides.length > 1 ? swipe.className : ""}`}
          style={slides.length > 1 ? swipe.style : undefined}
          {...(slides.length > 1 ? swipe.handlers : {})}
        >
          <div className="ex-showcase__track">
            {slides.map((s, i) => {
              const off = cyclicOffset(i, active, slides.length);
              const frozen = dragging || slideJumped(i, from, active, slides.length);

              return (
              <div
                key={i}
                className="ex-showcase__slide"
                style={{
                  transform: `translateX(calc(${off * 100}% + ${dragDx}px))`,
                  ...(frozen ? { transition: "none" } : null),
                }}
              >
                <div
                  className="ex-showcase__parallax"
                  style={{
                    transform: `translateX(calc(${off * 12}% - ${dragDx * 0.12}px))`,
                    ...(frozen ? { transition: "none" } : null),
                  }}
                >
                  <ResponsiveSlideImage
                    src={s.image}
                    srcMobile={s.imageMobile}
                    alt={s.caption ? `${alt} — ${s.caption}` : alt}
                    priority={i === 0}
                    containMobile={hasMobile && !s.imageMobile}
                  />
                </div>
              </div>
              );
            })}
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Өмнөх зураг"
                className="ex-showcase__edge ex-showcase__edge--prev"
              >
                <ChevronLeft size={22} strokeWidth={2} aria-hidden />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Дараагийн зураг"
                className="ex-showcase__edge ex-showcase__edge--next"
              >
                <ChevronRight size={22} strokeWidth={2} aria-hidden />
              </button>
            </>
          )}
        </div>

        <div className="ex-showcase__foot">
          <div className="ex-showcase__caption" key={active}>
            {cur?.caption && <p className="ex-showcase__caption-mn">{cur.caption}</p>}
          </div>

          {slides.length > 1 && (
            <div className="ex-showcase__controls">
              <div className="ex-showcase__arrows">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Өмнөх зураг"
                  className="ex-showcase__arrow"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Дараагийн зураг"
                  className="ex-showcase__arrow"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="ex-showcase__meter">
                <span className="ex-showcase__counter">
                  {String(active + 1).padStart(2, "0")}
                  <em>/</em>
                  {String(slides.length).padStart(2, "0")}
                </span>
                <div className="ex-showcase__progress">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={`${i + 1}-р зураг`}
                      aria-current={i === active}
                      className="ex-showcase__seg"
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0E0E10] ${
        hasMobile ? "aspect-[9/16]" : "aspect-video"
      } lg:aspect-auto lg:h-[clamp(520px,calc(100vh+4rem),1280px)] ${
        slides.length > 1 ? swipe.className : ""
      }`}
      style={slides.length > 1 ? swipe.style : undefined}
      {...(slides.length > 1 ? swipe.handlers : {})}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex h-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${active * 100}%)` }}
      >
        {slides.map((s, i) => (
          <div key={i} className="relative min-w-full h-full">
            <ResponsiveSlideImage
              src={s.image}
              srcMobile={s.imageMobile}
              alt={s.caption ? `${alt} — ${s.caption}` : alt}
              priority={i === 0}
              containMobile={hasMobile && !s.imageMobile}
            />
            {s.caption && (
              <>
                <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/75 via-black/35 to-transparent pointer-events-none" />
                <p
                  className="absolute left-6 lg:left-10 bottom-10 lg:bottom-24 text-white font-bold text-lg lg:text-2xl max-w-xl pr-6"
                  style={{ textShadow: "0 2px 16px rgba(0,0,0,0.85), 0 1px 3px rgba(0,0,0,0.6)" }}
                >
                  {s.caption}
                </p>
              </>
            )}
          </div>
        ))}
      </div>

      {title && (
        <>
          <div className="showcase-title-scrim" aria-hidden />
          <div className="showcase-title">
            <div className="container-page">
              <h2 className="showcase-head__title showcase-head__title--on-image">{title}</h2>
            </div>
          </div>
        </>
      )}

      {slides.length > 1 && (
        <>
          <div className="absolute bottom-24 right-10 z-10 hidden lg:flex gap-2">
            <button
              onClick={prev}
              aria-label="Өмнөх зураг"
              className="w-10 h-10 grid place-items-center rounded-full bg-white/10 backdrop-blur-sm border border-white/25 text-white hover:bg-white hover:text-[#17181B] transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              aria-label="Дараагийн зураг"
              className="w-10 h-10 grid place-items-center rounded-full bg-white/10 backdrop-blur-sm border border-white/25 text-white hover:bg-white hover:text-[#17181B] transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`${i + 1}-р зураг`}
                className={`h-1 rounded-full transition-all ${
                  i === active ? "w-7 bg-[#E20A17]" : "w-3.5 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
