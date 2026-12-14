import { getImageProps } from "next/image";
import type { SeriesImage } from "@/lib/series";

export function ArtImage({ image, alt = "", sizes = "100vw", priority = false, className }: {
  image: SeriesImage;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const common = { alt, fill: true, sizes, priority, className };
  const { props } = getImageProps({ ...common, src: image.src });
  const mobile = image.mobile ? getImageProps({ ...common, src: image.mobile }).props : null;

  return (
    <picture>
      {mobile && <source media="(max-width: 767px)" srcSet={mobile.srcSet} sizes={mobile.sizes} />}
      <img {...props} alt={alt} />
    </picture>
  );
}
