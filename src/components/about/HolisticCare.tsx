"use client";

import { useState } from "react";
import { Flower2, HandHeart, Leaf, Sprout } from "lucide-react";
import { useAbout } from "@/components/about/AboutProvider";
import { assetUrl } from "@/lib/api";
import CmsImage from "@/components/common/CmsImage";
import { defaultCarePillars, type CarePillar } from "@/lib/content/about";

const PILLAR_ICONS = new Map(Object.entries({
  flower: <Flower2 />,
  sprout: <Sprout />,
  "hand-heart": <HandHeart />,
  leaf: <Leaf />,
}));

function PillarIcon({ pillar, image }: { pillar: CarePillar; image: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  const width = pillar.iconWidth ?? 48;
  const height = pillar.iconHeight ?? 48;
  const defaultIcon = defaultCarePillars.find(({ title }) => title === pillar.title)?.icon;
  const icon = PILLAR_ICONS.get(pillar.icon || defaultIcon || "leaf") ?? <Leaf />;

  return (
    <span
      aria-hidden="true"
      className="mx-auto flex items-center justify-center rounded-full bg-[#E9EFDF] px-2 text-[#174A36]"
      style={{ width: `min(${Math.max(64, width + 16)}px, 100%)`, height: Math.max(64, height + 16) }}
    >
      <span className="flex items-center justify-center [&_svg]:size-full [&_svg]:stroke-[1.5]" style={{ width: `min(${width}px, 100%)`, height }}>
        {image && !imageFailed ? (
          <CmsImage
            src={image}
            alt=""
            width={width}
            height={height}
            className="object-contain"
            style={{ width: "100%", height }}
            onError={() => setImageFailed(true)}
          />
        ) : icon}
      </span>
    </span>
  );
}

export default function HolisticCare() {
  const { holisticCare } = useAbout();
  if (!holisticCare) return null;
  const pillars = holisticCare.items ?? defaultCarePillars;

  return (
    <section aria-labelledby="holistic-care-heading" className="w-full bg-[#FAF8F3] pt-2.5 sm:pt-3 pb-2.5 sm:pb-3 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-14 items-center">
          {/* Left Column: Eyebrow + Heading + 2 Paragraphs stacked tightly together */}
          <div className={pillars.length ? "lg:col-span-6" : "max-w-3xl lg:col-span-12"}>
            <span className="text-[11.5px] sm:text-[12px] font-semibold tracking-[1.5px] uppercase text-[#A58351]">
              {holisticCare.eyebrow}
            </span>
            <h2 id="holistic-care-heading" className="mt-1.5 font-serif text-[32px] sm:text-[38px] lg:text-[42px] font-medium leading-[1.14] text-[#0D3226]">
              {holisticCare.heading}
            </h2>
            <div className="mt-3.5 space-y-3 text-[14.5px] sm:text-[15px] font-medium leading-[1.65] text-[#4A5950]">
              {holisticCare.paragraph1 && <p>{holisticCare.paragraph1}</p>}
              {holisticCare.paragraph2 && <p>{holisticCare.paragraph2}</p>}
            </div>
          </div>

          {pillars.length > 0 && (
            <ul role="list" className="grid grid-cols-1 gap-y-3 sm:grid-cols-3 lg:col-span-6">
              {pillars.map((pillar, index) => {
                const image = assetUrl(pillar.iconImage?.trim());

                return (
                  <li
                    key={`${index}-${pillar.title}`}
                    className="border-[#DBCCAC] px-4 py-4 text-center not-first:border-t sm:px-3 sm:py-2 sm:not-first:border-t-0 sm:[&:not(:nth-child(3n+1))]:border-l xl:px-4"
                  >
                    <PillarIcon key={image} pillar={pillar} image={image} />
                    <h3 className="mx-auto mt-3 max-w-xs font-serif text-[20px] leading-tight font-semibold wrap-anywhere text-[#0D3226] lg:min-h-[2.5em] xl:text-[22px]">
                      {pillar.title}
                    </h3>
                    {pillar.description && (
                      <p className="mx-auto mt-2 max-w-xs text-[14px] leading-relaxed wrap-anywhere text-[#4A5950]">
                        {pillar.description}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
