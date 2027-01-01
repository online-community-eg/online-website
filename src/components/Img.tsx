"use client";

import type { Media } from "../services";

/** Responsive image. Below-the-fold by default; pass `priority` only for the hero. */
export default function Img({
  media,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
  className = "",
}: {
  media?: Media;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (!media) return <div className={`img-fallback ${className}`} aria-hidden />;
  return (
    <img
      className={className}
      src={media.src}
      srcSet={media.srcSet}
      sizes={media.srcSet ? sizes : undefined}
      alt={media.alt}
      width={media.width}
      height={media.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
