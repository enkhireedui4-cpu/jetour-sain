export function Poster({ src, srcMobile, mobile = "(max-width: 1023px)", priority = false, className = "" }: {
  src: string;
  srcMobile?: string;
  mobile?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <picture>
      {srcMobile && <source media={mobile} srcSet={srcMobile} />}
      <img
        src={src}
        alt=""
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover ${className}`}
      />
    </picture>
  );
}
