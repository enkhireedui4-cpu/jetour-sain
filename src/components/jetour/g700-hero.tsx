import Image from "next/image";
import type { CmsCarModel } from "@/lib/cms";
import { modelWordmark } from "@/lib/model-wordmark";
import { HeroVideo, type HeroSlideVideo } from "./hero-video";
import styles from "./g700-hero.module.css";

export function G700Hero({ model, video }: { model: CmsCarModel; video: HeroSlideVideo }) {
  const wordmark = modelWordmark(model.id);
  const horsepower = model.specs.power?.match(/^(\d+)\s+м\.х\.$/iu)?.[1] ?? "904";
  const dimensions = model.details.specGroups
    ?.flatMap((group) => group.rows)
    .find((row) => row.label === "Урт × өргөн × өндөр")?.value;

  return (
    <section className={styles.hero} aria-labelledby="g700-hero-title">
      <HeroVideo video={video} active label={model.name} playbackClassName={styles.playback} />

      <div className={styles.heading}>
        <h1 id="g700-hero-title">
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
        <p className={styles.subtitle}>Бартаат замд зориулсан хосолсон хөдөлгүүрт SUV</p>
        <div className={styles.powertrain}>
          <Image
            src="/models/g700/phev.png"
            alt="Plug-in Hybrid"
            width={3543}
            height={500}
            unoptimized
            className={styles.powertrainBadge}
          />
        </div>
      </div>

      <dl className={styles.metrics}>
        <div>
          <dt>Морины хүч</dt>
          <dd>{horsepower}</dd>
        </div>
        <div className={styles.desktopMetric}>
          <dt>Урт × өргөн × өндөр (мм)</dt>
          <dd>{dimensions?.replace(/\s*мм$/iu, "") || "5198 × 2050 × 1956"}</dd>
        </div>
        <div>
          <dt>Тэнхлэг хоорондын зай (мм)</dt>
          <dd>{model.specs.wheelbase?.replace(/\s*мм$/iu, "") || "2870"}</dd>
        </div>
      </dl>
    </section>
  );
}
