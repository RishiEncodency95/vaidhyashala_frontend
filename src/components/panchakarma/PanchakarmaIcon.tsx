"use client";

import { useState } from "react";
import { Leaf } from "lucide-react";
import CmsImage from "@/components/common/CmsImage";

export default function PanchakarmaIcon({ image, width, height, className = "max-w-full" }: {
  image: string;
  width: number;
  height: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center text-[#174A36] ${className}`}
      style={{ width, height }}
    >
      {image && !failed ? (
        <CmsImage
          src={image}
          alt=""
          width={width}
          height={height}
          className="object-contain"
          style={{ width: "100%", height }}
          onError={() => setFailed(true)}
        />
      ) : <Leaf className="size-full" strokeWidth={1.6} />}
    </span>
  );
}
