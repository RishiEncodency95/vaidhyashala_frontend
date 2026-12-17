"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Bone, Flower2, Leaf, MoonStar, Sparkles, Utensils, Wind } from "lucide-react";
import CmsImage from "@/components/common/CmsImage";
import PlanConsultationModal from "@/components/consultation/PlanConsultationModal";
import { assetUrl } from "@/lib/api";
import { defaultConcernItems, type ConcernItem } from "@/lib/content/concerns";

const FALLBACK_ICONS = new Map(Object.entries({
  digestive: <Utensils />,
  joint: <Bone />,
  "skin-hair": <Sparkles />,
  "womens-health": <Flower2 />,
  respiratory: <Wind />,
  "stress-sleep": <MoonStar />,
}));

const CARD_CLASS = "flex h-full min-h-18 w-full items-center gap-2 rounded-xl border border-[#ECE6DB] bg-[#FAF8F3] px-2 py-2 text-left text-[13px] leading-tight font-semibold text-[#0D3226] transition-colors hover:border-[#B6C8AD] hover:bg-[#F1F5EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#265642] sm:gap-3 sm:px-3.5 sm:text-[14px]";

function concernLink(link?: string) {
  const href = link?.trim() ?? "";
  if (!href || /^(\/|\/home)?#consultation$/i.test(href)) return "";
  try {
    const { protocol } = new URL(href, "https://vaidhyashala.example");
    return ["http:", "https:", "mailto:", "tel:"].includes(protocol) ? href : "";
  } catch {
    return "";
  }
}

function ConcernIcon({ item, image }: { item: ConcernItem; image: string }) {
  const [failed, setFailed] = useState(false);
  const normalizedLabel = item.label.toLowerCase().replace(/’/g, "'");
  const defaultIcon = defaultConcernItems.find(({ label }) => label.toLowerCase() === normalizedLabel)?.icon;
  const icon = FALLBACK_ICONS.get(item.icon || defaultIcon || "leaf") ?? <Leaf />;
  const hasSize = item.iconWidth !== undefined && item.iconHeight !== undefined;
  const width = item.iconWidth ?? 32;
  const height = item.iconHeight ?? 32;

  return (
    <span
      aria-hidden="true"
      className="flex size-8 max-w-[42%] shrink-0 items-center justify-center rounded-full bg-[#E8EEDC] text-[#205442] [&_svg]:stroke-[1.7] sm:size-11"
      style={hasSize ? { width: `min(${width + 8}px, 42%)`, height: Math.max(32, height + 8) } : undefined}
    >
      <span
        className={hasSize ? "flex [&_svg]:size-full" : "contents [&_svg]:size-5 sm:[&_svg]:size-6"}
        style={hasSize ? { width: `min(${width}px, 100%)`, height } : undefined}
      >
        {image && !failed ? (
          <CmsImage
            src={image}
            alt=""
            width={width}
            height={height}
            className={hasSize ? "object-contain" : "size-6 object-contain sm:size-8"}
            style={hasSize ? { width: "100%", height } : undefined}
            onError={() => setFailed(true)}
          />
        ) : icon}
      </span>
    </span>
  );
}

export default function ConcernCards({ items }: { items?: ConcernItem[] }) {
  const [selectedConcern, setSelectedConcern] = useState<string | null>(null);
  const closeConsultation = useCallback(() => setSelectedConcern(null), []);
  const cards = items ?? defaultConcernItems;
  if (!cards.length) return null;

  return (
    <>
      <ul role="list" className="mt-3.5 grid grid-cols-2 gap-2 sm:mt-4 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6">
        {cards.map((item, index) => {
          const href = concernLink(item.link);
          const image = assetUrl(item.iconImage?.trim());
          const content = (
            <>
              <ConcernIcon key={image} item={item} image={image} />
              <span className="min-w-0 wrap-anywhere">{item.label}</span>
            </>
          );

          return (
            <li key={`${index}-${item.label}`}>
              {href ? (
                <Link href={href} className={CARD_CLASS}>
                  {content}
                </Link>
              ) : (
                <button type="button" aria-haspopup="dialog" className={`${CARD_CLASS} cursor-pointer`} onClick={() => setSelectedConcern(item.label)}>
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {selectedConcern !== null && (
        <PlanConsultationModal isOpen initialMessage={selectedConcern} onClose={closeConsultation} />
      )}
    </>
  );
}
