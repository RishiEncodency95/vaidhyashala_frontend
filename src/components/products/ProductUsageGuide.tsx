"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, Soup, Sprout, TriangleAlert } from "lucide-react";
import CmsImage from "@/components/common/CmsImage";
import { ProductMedia } from "@/components/products/ProductMedia";
import { assetUrl } from "@/lib/api";
import { DEFAULT_USAGE_GUIDE_IMAGE, useProductPageTexts } from "@/lib/content/products";
import { DEFAULT_PRECAUTIONS, extractFromInfo, ingredients, netQuantity, productExtras, splitIngredient } from "@/lib/productExtras";

export interface ProductUsageGuideProps {
  title: string;
  guideImage?: string;
  defaultGuideImage?: string;
  category?: string;
  productInfo?: string;
  directions?: string;
  usageNotes?: string;
  productType?: string;
  packOptions?: string;
  description?: string;
  howToSteps?: string[];
  keyIngredients?: string;
  precautionsText?: string;
  netQuantity?: string;
  formulationType?: string;
  manufacturer?: string;
  shelfLife?: string;
  batchExpiry?: string;
  countryOfOrigin?: string;
  additionalSpecifications?: string;
}

/*
 * "Product Specifications & Usage Guide" block under the product details.
 * Desktop cards use the reference grid in a 1430-unit-wide container.
 * The heading above them grows independently when its text wraps.
 */
const FIRST_CARD_TOP = 175;
const u = (n: number) => `calc(var(--gu) * ${n})`;
const at = (left: number, top: number, extra: CSSProperties = {}): CSSProperties => ({
  position: "absolute",
  left: u(left),
  top: u(top - FIRST_CARD_TOP),
  ...extra,
});
/** One text line whose glyphs are vertically centred on `cy` (Poppins sits high, hence +2). */
const line = (left: number, cy: number, size: number, extra: CSSProperties = {}): CSSProperties =>
  at(left, cy + 2 - size * 0.65, { fontSize: u(size * 0.87), lineHeight: u(size * 1.3), whiteSpace: "nowrap", ...extra });
/** Same, centred horizontally on `cx`. */
const cline = (cx: number, cy: number, size: number, extra: CSSProperties = {}): CSSProperties =>
  line(cx, cy, size, { transform: "translateX(-50%)", textAlign: "center", ...extra });

const INK = "#002702";
const TAB_BG = "linear-gradient(180deg,#20790B 0%,#136409 50%,#034F04 100%)";
const CARD_BORDER = "#C3DFB7";
const ALT_ROW = "#E5F1DC";

/* eslint-disable @next/next/no-img-element -- small fixed-size design crops */

function Tab({ left, top, width, height, icon, label, size }: {
  left: number; top: number; width: number; height: number; icon: ReactNode; label: string; size: number; textLeft?: number;
}) {
  return (
    <div
      style={at(left, top, {
        width: u(width),
        height: u(height),
        background: TAB_BG,
        borderRadius: `${u(10)} ${u(height / 2)} ${u(height / 2)} ${u(10)}`,
        boxShadow: `0 ${u(2)} ${u(4)} rgba(3,79,4,0.25)`,
        zIndex: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: u(10),
        paddingLeft: u(16),
        paddingRight: u(16),
      })}
    >
      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0 }}>
        {icon}
      </span>
      <h3
        className="font-medium text-white"
        style={{
          fontSize: u(size * 0.87),
          lineHeight: 1,
          margin: 0,
          whiteSpace: "nowrap",
          letterSpacing: "-0.01em",
          textAlign: "center",
        }}
      >
        {label}
      </h3>
    </div>
  );
}

function Card({ left, top, width, height }: { left: number; top: number; width: number; height: number }) {
  return (
    <div
      aria-hidden
      style={at(left, top, {
        width: u(width),
        height: u(height),
        border: `${u(1.5)} solid ${CARD_BORDER}`,
        borderBottomWidth: u(3),
        borderRadius: u(16),
        background: "#FDFEFD",
        boxShadow: `0 ${u(3)} ${u(8)} rgba(60,120,40,0.08)`,
      })}
    />
  );
}

function GuideArtwork({ sources }: { sources: string[] }) {
  const [index, setIndex] = useState(0);
  return (
    <CmsImage
      key={sources[index]}
      src={sources[index]}
      alt=""
      width={600}
      height={1200}
      sizes="(min-width: 1280px) 300px, 1px"
      onError={() => setIndex(Math.min(index + 1, sources.length - 1))}
      className="mix-blend-multiply"
      style={at(0, 100, { width: u(300), height: u(600), objectFit: "contain" })}
    />
  );
}

function GuideItems({ label, items, ordered = false, style }: {
  label: string;
  items: ReactElement[];
  ordered?: boolean;
  style?: CSSProperties;
}) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const scrollable = items.length > 3;
  const List = ordered ? "ol" : "ul";

  useEffect(() => {
    const element = viewport.current;
    if (!element || !scrollable) return;
    const updateEdges = () => {
      const start = element.scrollLeft < 2;
      const end = element.scrollWidth - element.clientWidth - element.scrollLeft < 2;
      setEdges((previous) => previous.start === start && previous.end === end ? previous : { start, end });
    };
    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    element.addEventListener("scroll", updateEdges, { passive: true });
    updateEdges();
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", updateEdges);
    };
  }, [scrollable, items.length]);

  const move = (direction: -1 | 1) => {
    const element = viewport.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth / 3 });
  };
  const controlClass = "grid size-7 shrink-0 place-items-center rounded-full border border-[#BCD8AC] bg-white text-[#1F6B12] hover:bg-[#EEF5EB] disabled:opacity-35 xl:size-[calc(var(--gu)*30)]";

  return (
    <div className="flex min-w-0 items-center gap-1" style={style}>
      {scrollable && (
        <button type="button" className={controlClass} aria-label={`Previous ${label}`} aria-controls={id} disabled={edges.start} onClick={() => move(-1)}>
          <ProductMedia slot="guide-previous"><ChevronLeft aria-hidden className="size-4" /></ProductMedia>
        </button>
      )}
      <div
        ref={viewport}
        id={id}
        role={scrollable ? "region" : undefined}
        aria-label={scrollable ? label : undefined}
        tabIndex={scrollable ? 0 : undefined}
        className={`min-w-0 flex-1 ${scrollable ? "snap-x snap-mandatory overflow-x-auto motion-safe:scroll-smooth [scrollbar-width:none]" : ""}`}
      >
        <List className="m-0 grid list-none auto-cols-[calc(100%/3)] grid-flow-col p-0">
          {items.map((item) => (
            <li key={item.key} className="min-w-0 snap-start">{item}</li>
          ))}
        </List>
      </div>
      {scrollable && (
        <button type="button" className={controlClass} aria-label={`Next ${label}`} aria-controls={id} disabled={edges.end} onClick={() => move(1)}>
          <ProductMedia slot="guide-next"><ChevronRight aria-hidden className="size-4" /></ProductMedia>
        </button>
      )}
    </div>
  );
}

function SpecificationsList({ rows, style }: { rows: [string, string][]; style?: CSSProperties }) {
  return (
    <div
      role="region"
      aria-label="Product specification details"
      tabIndex={0}
      className="max-h-[300px] overflow-x-hidden overflow-y-auto [scrollbar-color:#2D8717_#EEF5EB] [scrollbar-width:thin] xl:max-h-none"
      style={style}
    >
      <dl className="m-0 space-y-1.5 text-[13.5px] font-medium leading-tight xl:space-y-[calc(var(--gu)*2)] xl:text-[calc(var(--gu)*14.5)] xl:leading-[calc(var(--gu)*17)]">
        {rows.map(([label, value], index) => (
          <div
            key={`${label}-${index}`}
            className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)] items-center gap-x-2 rounded-lg px-3 py-1.5 xl:grid-cols-[calc(var(--gu)*382)_minmax(0,1fr)] xl:gap-x-0 xl:rounded-[calc(var(--gu)*4)] xl:py-[calc(var(--gu)*2)] xl:ps-[calc(var(--gu)*53)] xl:pe-[calc(var(--gu)*8)]"
            style={{ background: index % 2 ? ALT_ROW : undefined }}
          >
            <dt className="min-w-0 wrap-anywhere text-[#111]">{label}</dt>
            <dd className="m-0 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-[#222] xl:grid-cols-[calc(var(--gu)*47)_minmax(0,1fr)] xl:gap-x-0">
              <span aria-hidden className="text-[#555]">:</span>
              <span className="min-w-0 wrap-anywhere">{value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ProductUsageGuide({
  title,
  guideImage,
  defaultGuideImage,
  category = "",
  productInfo = "",
  directions = "",
  productType = "",
  packOptions = "",
  howToSteps = [],
  keyIngredients = "",
  precautionsText = "",
  netQuantity: netQuantityProp = "",
  formulationType: formulationTypeProp = "",
  manufacturer: manufacturerProp = "",
  shelfLife: shelfLifeProp = "",
  batchExpiry: batchExpiryProp = "",
  countryOfOrigin: countryOfOriginProp = "",
  additionalSpecifications = "",
}: ProductUsageGuideProps) {
  const isTriphala = title.toLowerCase().includes("triphala");
  const extras = productExtras(title);
  const texts = useProductPageTexts();
  const artworkSources = Array.from(new Set([
    guideImage,
    defaultGuideImage,
    assetUrl(texts.guideImage.trim()),
    DEFAULT_USAGE_GUIDE_IMAGE,
  ].filter((src): src is string => Boolean(src) && src !== "/product-v2/guide-woman.png")));
  const subtitle = category || productType || extras.guideSubtitle || "Classical Ayurvedic Formulation";

  // Steps
  const parseStepLines = (step: string): string[] => {
    if (step.includes("\n")) return step.split("\n").map((s) => s.trim()).filter(Boolean);
    const m = step.match(/^(.*?)\s*(\(.*?\))\s*$/);
    if (m) return [m[1].trim(), m[2].trim()];
    const m2 = step.match(/^(Mix with)\s+(.+)$/i);
    if (m2) return [m2[1], m2[2]];
    return [step];
  };
  const customSteps = howToSteps.map((s) => ({ lines: parseStepLines(s) }));
  const steps = customSteps.length ? customSteps : (isTriphala && extras.howToSteps?.length ? extras.howToSteps : []);

  // Key Ingredients
  const ingRawLines = keyIngredients.trim()
    ? keyIngredients.split("\n").map((l) => l.trim()).filter(Boolean)
    : ingredients(productInfo);
  const ingList = ingRawLines.map(splitIngredient);

  const stepItems = steps.map(({ lines }, index) => (
    <div key={index} className="relative flex min-w-0 flex-col items-center px-1 text-center text-[12.5px] font-medium leading-tight wrap-anywhere text-[#111] xl:h-[calc(var(--gu)*106)] xl:overflow-y-auto xl:text-[calc(var(--gu)*13)] xl:[scrollbar-width:thin]">
      <ProductMedia slot={`usage-step-${index + 1}`}><img src={`/product-v2/step${Math.min(index + 1, 3)}.png?v=2`} alt="" className="mb-1 h-[46px] w-auto max-w-full shrink-0 object-contain xl:mb-[calc(var(--gu)*3)] xl:h-[calc(var(--gu)*60)]" /></ProductMedia>
      {lines.map((text, line) => <span className="max-w-full" key={line}>{text}</span>)}
      {steps.length <= 3 && index < steps.length - 1 && (
        <ProductMedia slot="guide-step-arrow"><ChevronRight aria-hidden className="absolute right-0 top-[calc(var(--gu)*24)] hidden size-[calc(var(--gu)*18)] text-[#1F6B12] xl:block" strokeWidth={2.8} /></ProductMedia>
      )}
    </div>
  ));
  const ingredientItems = ingList.map(({ image, name, botanical }, index) => (
    <div key={index} className={`flex min-w-0 flex-col items-center px-1 text-center leading-tight wrap-anywhere xl:h-[calc(var(--gu)*78)] xl:overflow-y-auto xl:[scrollbar-width:thin] ${index > 0 ? "xl:border-l xl:border-[#D9D9DA]" : ""}`}>
      <div className="flex h-[38px] w-full shrink-0 items-center justify-center xl:h-[calc(var(--gu)*45)]">
        <ProductMedia slot={`ingredient-${index + 1}`} className="max-h-full w-auto max-w-full object-contain mix-blend-multiply">
          {image ? <img src={image} alt="" className="max-h-full w-auto max-w-full object-contain mix-blend-multiply" /> : undefined}
        </ProductMedia>
      </div>
      <span className="max-w-full text-[13px] font-medium text-[#111] xl:text-[calc(var(--gu)*13)]">{name}</span>
      {botanical && <span className="max-w-full text-[11.5px] text-[#555] xl:text-[calc(var(--gu)*12)]">({botanical})</span>}
    </div>
  ));

  // Precautions
  const customPrecautions = precautionsText.trim()
    ? precautionsText.split("\n").map((l) => l.trim()).filter(Boolean)
    : [];
  const precautions = customPrecautions.length ? customPrecautions : (extras.precautions ?? DEFAULT_PRECAUTIONS);

  // Specifications
  const netQty =
    netQuantityProp.trim() ||
    (packOptions && !/confirm with/i.test(packOptions) ? packOptions : "") ||
    netQuantity(productInfo) ||
    extras.netQuantity ||
    "As per pack";
  const formType =
    formulationTypeProp.trim() ||
    productType ||
    extractFromInfo(productInfo, "Formulation Type") ||
    extras.formulationType ||
    "Classical Ayurvedic Formulation";
  const mfg =
    manufacturerProp.trim() ||
    extractFromInfo(productInfo, "Manufacturer / Marketer") ||
    extractFromInfo(productInfo, "Manufacturer") ||
    "As per product label";
  const shelfLife =
    shelfLifeProp.trim() ||
    extractFromInfo(productInfo, "Shelf Life") ||
    "As per product label";
  const batchInfo =
    batchExpiryProp.trim() ||
    extractFromInfo(productInfo, "Batch No. / Mfg. / Expiry") ||
    extractFromInfo(productInfo, "Batch") ||
    "Available on bottle label";
  const country =
    countryOfOriginProp.trim() ||
    extractFromInfo(productInfo, "Country of Origin") ||
    "India";

  const specs: [string, string][] = [
    ["Product Name", title || "Ayurvedic Product"],
    ["Product Category", category || subtitle || "Ayurvedic Preparations"],
    ["Net Quantity", netQty],
    ["Formulation Type", formType],
    ["Manufacturer / Marketer", mfg],
    ["Shelf Life", shelfLife],
    ["Batch No. / Mfg. / Expiry", batchInfo],
    ["Country of Origin", country],
  ];

  for (const row of additionalSpecifications.split("\n")) {
    const separator = row.indexOf(":");
    if (separator < 0) continue;
    const label = row.slice(0, separator).trim();
    const value = row.slice(separator + 1).trim();
    if (label && value) specs.push([label, value]);
  }

  return (
    <section
      aria-labelledby="usage-guide-title"
      className="py-2 lg:py-4 xl:[container-type:inline-size]"
      style={{ "--gu": "calc(100cqw / 1430)", color: INK } as CSSProperties}
    >
      <header className="relative z-10 flex flex-col items-center gap-2 text-center xl:-mt-[calc(var(--gu)*14)] xl:min-h-[calc(var(--gu)*175)] xl:gap-[calc(var(--gu)*12)] xl:pb-[calc(var(--gu)*12)] xl:pt-[calc(var(--gu)*20)]">
        <div className="flex w-full items-center justify-center gap-2 xl:gap-[calc(var(--gu)*14)]">
          <span aria-hidden className="h-px min-w-2 max-w-[16%] flex-1 bg-[#4B754D] xl:h-[calc(var(--gu)*2)] xl:min-w-[calc(var(--gu)*16)] xl:max-w-[calc(var(--gu)*112)]" />
          <p className="min-w-0 wrap-anywhere text-[26px] font-semibold leading-tight xl:text-[calc(var(--gu)*29.5)] xl:leading-[calc(var(--gu)*39)]">
            {title}
          </p>
          <span aria-hidden className="h-px min-w-2 max-w-[16%] flex-1 bg-[#4B754D] xl:h-[calc(var(--gu)*2)] xl:min-w-[calc(var(--gu)*16)] xl:max-w-[calc(var(--gu)*112)]" />
        </div>
        {subtitle && (
          <p className="w-fit max-w-full rounded-full bg-[#E3F3D2] px-4 py-1 text-[14px] font-semibold leading-tight wrap-anywhere text-[#1B4D12] xl:max-w-[calc(var(--gu)*820)] xl:px-[calc(var(--gu)*16)] xl:py-[calc(var(--gu)*4)] xl:text-[calc(var(--gu)*14)] xl:leading-[calc(var(--gu)*18)]">
            {subtitle}
          </p>
        )}
        <h2 id="usage-guide-title" className="max-w-full wrap-anywhere text-[22px] font-semibold leading-tight xl:max-w-[calc(var(--gu)*820)] xl:text-[calc(var(--gu)*28)] xl:leading-[calc(var(--gu)*36)]">
          {texts.guideHeading}
        </h2>
        <span aria-hidden className="h-1 w-[100px] rounded bg-[#FBC408] xl:h-[calc(var(--gu)*4)] xl:w-[calc(var(--gu)*122)]" />
      </header>
      {/* ================= Desktop ================= */}
      <div className="hidden xl:block">
        <div className="relative" style={{ height: u(700 - FIRST_CARD_TOP) }}>
          <GuideArtwork key={JSON.stringify(artworkSources)} sources={artworkSources} />

          {/* How to use */}
          <Card left={305} top={195} width={587} height={133} />
          <Tab left={303} top={175} width={262} height={37} size={18} textLeft={392} label="How to Use" icon={<ProductMedia slot="guide-steps"><Soup style={{ width: u(26), height: u(24) }} strokeWidth={2} /></ProductMedia>} />
          {steps.length ? (
            <GuideItems label="usage steps" items={stepItems} ordered style={at(316, 214, { width: u(565) })} />
          ) : (
            <div style={at(335, 222, { width: u(530), color: "#222" })}>
              <p className="font-medium" style={{ fontSize: u(13.5), lineHeight: u(20), margin: 0 }}>
                {directions || "Use as directed on the product label or as advised by your treating doctor."}
              </p>
            </div>
          )}

          {/* Key ingredients */}
          <Card left={305} top={352} width={587} height={101} />
          <Tab left={305} top={337} width={265} height={33} size={17} textLeft={385} label="Key Ingredients" icon={<ProductMedia slot="guide-ingredients"><Sprout style={{ width: u(24), height: u(22) }} strokeWidth={2} /></ProductMedia>} />
          {ingList.length ? (
            <GuideItems label="key ingredients" items={ingredientItems} style={at(316, 371, { width: u(565) })} />
          ) : (
            <p className="font-medium" style={cline(598, 410, 14, { color: "#333", margin: 0 })}>
              Ingredients as printed on the product label. Ask our clinic team for complete details.
            </p>
          )}

          {/* Precautions */}
          <Card left={910} top={205} width={520} height={250} />
          <Tab left={908} top={175} width={262} height={37} size={18} textLeft={998} label="Precautions" icon={<ProductMedia slot="guide-precautions"><TriangleAlert style={{ width: u(26), height: u(24) }} strokeWidth={2} /></ProductMedia>} />
          {/* All of them, in the card: what doesn't fit scrolls (the design's four fill it exactly) */}
          <div className="[scrollbar-color:#2D8717_#EEF5EB] [scrollbar-width:thin]" style={at(925, 220, { width: u(495), height: u(228), overflowY: "auto" })}>
            {precautions.map((t, i) => (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: u(21), minHeight: u(52), paddingLeft: u(25) }}>
                <ProductMedia slot={`precaution-${i + 1}`}><img src={`/product-v2/prec${(i % 4) + 1}.png`} alt="" style={{ width: u(44), height: u(42), flexShrink: 0 }} /></ProductMedia>
                <p
                  className="font-medium"
                  style={{
                    width: u(390),
                    fontSize: u(13.5),
                    lineHeight: u(19),
                    color: "#222",
                    margin: 0,
                    padding: `${u(8)} 0`,
                    borderTop: i > 0 ? `${u(1)} solid #EDEDED` : undefined,
                  }}
                >
                  {t}
                </p>
              </div>
            ))}
          </div>

          {/* Specifications */}
          <Card left={310} top={487} width={1118} height={204} />
          <Tab left={307} top={465} width={379} height={37} size={19} textLeft={388} label="Product Specifications" icon={<ProductMedia slot="guide-specifications"><ClipboardList style={{ width: u(24), height: u(24) }} strokeWidth={1.8} /></ProductMedia>} />
          <SpecificationsList rows={specs} style={at(315, 503.5, { width: u(1109), height: u(183) })} />
        </div>
      </div>

      {/* ================= Mobile / tablet ================= */}
      <div className="xl:hidden">
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <MobileCard title="How to Use" icon={<ProductMedia slot="guide-steps"><Soup className="h-5 w-5" /></ProductMedia>}>
            {steps.length ? (
              <GuideItems label="usage steps" items={stepItems} ordered />
            ) : (
              <p className="text-[13px] font-medium leading-[20px] text-[#222]">
                {directions || "Use as directed on the product label or as advised by your treating doctor."}
              </p>
            )}
          </MobileCard>
          <MobileCard title="Precautions" icon={<ProductMedia slot="guide-precautions"><TriangleAlert className="h-5 w-5" /></ProductMedia>}>
            <ul className="max-h-[200px] space-y-2 overflow-y-auto [scrollbar-color:#2D8717_#EEF5EB] [scrollbar-width:thin]">
              {precautions.map((t, i) => (
                <li key={t} className="flex items-center gap-3 text-[13px] font-medium text-[#222]">
                  <ProductMedia slot={`precaution-${i + 1}`}><img src={`/product-v2/prec${(i % 4) + 1}.png`} alt="" className="h-[36px] w-[38px] shrink-0" /></ProductMedia>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </MobileCard>
          {ingList.length > 0 ? (
            <MobileCard title="Key Ingredients" icon={<ProductMedia slot="guide-ingredients"><Sprout className="h-5 w-5" /></ProductMedia>}>
              <GuideItems label="key ingredients" items={ingredientItems} />
            </MobileCard>
          ) : (
            <MobileCard title="Key Ingredients" icon={<ProductMedia slot="guide-ingredients"><Sprout className="h-5 w-5" /></ProductMedia>}>
              <p className="text-[12.5px] font-medium leading-[19px] text-[#333]">
                Ingredients as printed on the product label. Ask our clinic team for complete details.
              </p>
            </MobileCard>
          )}
          <MobileCard title="Product Specifications" icon={<ProductMedia slot="guide-specifications"><ClipboardList className="h-5 w-5" /></ProductMedia>} wide>
            <SpecificationsList rows={specs} />
          </MobileCard>
        </div>
      </div>
    </section>
  );
}

function MobileCard({ title, icon, children, wide = false }: { title: string; icon: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`relative rounded-2xl border-[1.5px] border-b-[3px] bg-[#FDFEFD] px-4 pb-4 pt-9 ${wide ? "md:col-span-2" : ""}`} style={{ borderColor: CARD_BORDER }}>
      <div className="absolute -top-4 left-4 flex h-[34px] items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium text-white shadow-sm" style={{ background: TAB_BG }}>
        {icon}
        <span className="translate-y-px">{title}</span>
      </div>
      {children}
    </div>
  );
}
