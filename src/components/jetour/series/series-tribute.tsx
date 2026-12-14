"use client";

import { useEffect, useRef, useState } from "react";
import { ArtImage } from "./art-image";
import type { Series } from "@/lib/series";

export function SeriesTribute({ tribute }: { tribute: Series["tribute"] }) {
  const [active, setActive] = useState(0);
  const marks = useRef<(HTMLDivElement | null)[]>([]);
  const { title, lines, images } = tribute;

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(marks.current.indexOf(e.target as HTMLDivElement));
        }
      },
      { threshold: 0.5 }
    );
    marks.current.forEach((m) => m && io.observe(m));
    return () => io.disconnect();
  }, []);

  const shown = Math.min(active, images.length - 1);

  return (
    <section className="sp-trib" style={{ height: `${lines.length * 100}svh` }}>
      <div className="sp-trib__stage">
        {images.map((src, i) => (
          <div key={src} className="sp-trib__pic" data-on={i === shown}>
            <ArtImage image={{ src }} className="sp-trib__img" />
          </div>
        ))}
        <div className="sp-trib__text">
          <h2 className="sp-trib__title sp-rise">{title}</h2>
          <div className="sp-trib__lines">
            {lines.map((line, i) => (
              <p key={line} className="sp-trib__line" data-on={i === active}>
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>
      <div className="sp-trib__marks" aria-hidden="true">
        {lines.map((line, i) => (
          <div
            key={line}
            ref={(el) => {
              marks.current[i] = el;
            }}
            className="sp-screen"
          />
        ))}
      </div>
    </section>
  );
}
