import Image from "next/image";
import type { CmsCarModel } from "@/lib/cms";
import type { ModelHero } from "@/lib/model-media";
import { modelWordmark } from "@/lib/model-wordmark";
import { HeroVideo } from "./hero-video";
import styles from "./model-video-hero.module.css";

const bare = (value: string) => value.replace(/(\d),(\d{3})/g, "$1$2").replace(/\s*\(.*$/u, "").replace(/\s*(мм|м\.х\.|кВт|Н·?м)$/iu, "").trim();

export function ModelVideoHero({ model, hero }: { model: CmsCarModel; hero: ModelHero }) {
  const wordmark = modelWordmark(model.id);
  const rows = model.details.specGroups?.flatMap((group) => group.rows) ?? [];
  const metrics = hero.metrics.flatMap((metric) => {
    const value = rows.find((row) => row.label === metric.source)?.value
      ?? model.specs[metric.source as keyof CmsCarModel["specs"]];
    return value ? [{ ...metric, value: bare(value) }] : [];
  });

  return (
    <section
      className={styles.hero}
      aria-labelledby="model-hero-title"
      style={hero.shade ? ({ "--shade": hero.shade } as React.CSSProperties) : undefined}
    >
      {hero.video ? (
        <HeroVideo video={hero.video} active priority label={model.name} playbackClassName={styles.playback} />
      ) : hero.still ? (
        <>
          <Image src={hero.still.srcMobile} alt="" fill priority sizes="(min-width: 1024px) 1px, 100vw" className="object-cover lg:hidden" />
          <Image
            src={hero.still.src}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 100vw, 1px"
            className="hidden object-cover lg:block"
            style={hero.still.focusY !== undefined ? { objectPosition: `50% ${hero.still.focusY}%` } : undefined}
          />
        </>
      ) : null}
      {hero.shade ? <div className={styles.shade} aria-hidden /> : null}

      <div className={styles.heading}>
        <h1 id="model-hero-title">
          {wordmark ? (
            <>
              <span className="sr-only">{model.name}</span>
              <Image
                src={wordmark.src}
                width={wordmark.w}
                height={wordmark.h}
                sizes="(min-width: 1024px) 22.5vw, 56vw"
                alt=""
                loading="eager"
                className={styles.wordmark}
              />
            </>
          ) : model.name}
        </h1>
        <p className={styles.subtitle}>{hero.subtitle}</p>
        {hero.phev ? (
          <div className={styles.powertrain}>
            <Image
              src="/models/phev.png"
              alt="Plug-in Hybrid"
              width={3543}
              height={500}
              sizes="(min-width: 1024px) 20vw, 40vw"
              className={styles.powertrainBadge}
            />
          </div>
        ) : null}
      </div>

      <dl className={styles.metrics}>
        {metrics.map((metric) => (
          <div key={metric.label} className={metric.wide ? styles.desktopMetric : undefined}>
            <dt>{metric.label}</dt>
            <dd>{metric.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
