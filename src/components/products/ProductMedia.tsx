"use client";

import { createContext, useContext, useState, type CSSProperties, type ReactElement } from "react";
import CmsImage from "@/components/common/CmsImage";

type MediaOverrides = Record<string, string>;
export const ProductMediaContext = createContext<MediaOverrides | undefined>(undefined);

export function ProductMedia({ slot, overrides, children, className, sizes = "64px" }: {
  slot: string;
  overrides?: MediaOverrides;
  children?: ReactElement<{ className?: string; style?: CSSProperties }>;
  className?: string;
  sizes?: string;
}) {
  const productMedia = useContext(ProductMediaContext);
  const [failedUrl, setFailedUrl] = useState("");
  const url = (overrides ?? productMedia)?.[slot];

  if (!url || url === failedUrl) return children ?? null;

  return (
    <CmsImage
      src={url}
      alt=""
      aria-hidden
      data-product-media={slot}
      width={96}
      height={96}
      sizes={sizes}
      className={className ?? `${children?.props.className ?? ""} object-contain`}
      style={children?.props.style}
      onError={() => setFailedUrl(url)}
    />
  );
}
