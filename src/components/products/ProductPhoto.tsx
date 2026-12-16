"use client";

import { useState } from "react";
import CmsImage from "@/components/common/CmsImage";

/**
 * A product's photo in its frame, at the scale of the first product's (a 4:3 photo, the bottle whole).
 * A photo much taller than the frame (a 2:3 portrait of a bottle) isn't cropped and zoomed to fill it: it is shown
 * whole, centred, over a blurred copy of itself. Any other photo fills the frame as before. The photo stays hidden until
 * its shape is known, so a portrait never flashes zoomed in first.
 */
export default function ProductPhoto({
  src,
  alt,
  sizes,
  frameRatio,
  priority,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  /** The frame's width / height */
  frameRatio: number;
  priority?: boolean;
  /** Extra classes for the photo (a hover zoom) */
  className?: string;
}) {
  // null: not loaded yet; true: taller than the frame (shown whole)
  const [tall, setTall] = useState<boolean | null>(null);
  const [loadedSrc, setLoadedSrc] = useState(src);
  // (a new photo in the same frame — the gallery — is measured again)
  if (loadedSrc !== src) {
    setLoadedSrc(src);
    setTall(null);
  }

  return (
    <>
      {tall && (
        <CmsImage
          fill
          sizes={sizes}
          src={src}
          alt=""
          aria-hidden
          className="scale-110 object-cover object-center opacity-80 blur-xl"
        />
      )}
      <CmsImage
        fill
        priority={priority}
        sizes={sizes}
        src={src}
        alt={alt}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth && img.naturalHeight) setTall(img.naturalWidth / img.naturalHeight < frameRatio * 0.85);
          else setTall(false);
        }}
        className={`${tall ? "object-contain" : "object-cover"} object-center transition-opacity duration-200 ${tall === null ? "opacity-0" : "opacity-100"} ${className}`}
      />
    </>
  );
}
