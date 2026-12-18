"use client";

import { type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { builtinCategoryNames } from "@/lib/builtinProducts";
import { poppins } from "@/lib/fonts";
import ProductPhoto from "@/components/products/ProductPhoto";
import { ProductMedia } from "@/components/products/ProductMedia";
import { useCatalogProducts, type Product } from "@/components/products/ProductCatalog";
import { useProductPageTexts } from "@/lib/content/products";

/** The tag icons of the design, one per category (in the catalogue's category order) */
const TAG_ICONS = ["/explore-v2/tag1.png", "/explore-v2/tag2.png", "/explore-v2/tag3.png", "/explore-v2/tag4.png", "/explore-v2/tag5.png"];
const tagIconFor = (category: string) => {
  const i = builtinCategoryNames.findIndex((n) => n.toLowerCase() === category.toLowerCase());
  return TAG_ICONS[Math.max(i, 0) % TAG_ICONS.length];
};

/* Design grid: the card row spans 1416 units, mapped onto the page container. */
const u = (n: number) => `calc(var(--eu) * ${n})`;
const at = (left: number, top: number, extra: CSSProperties = {}): CSSProperties => ({ position: "absolute", left: u(left), top: u(top), ...extra });
/** Text line whose glyphs are vertically centred on `cy` (Poppins sits high, hence +2). */
const line = (left: number, cy: number, size: number, extra: CSSProperties = {}): CSSProperties =>
  at(left, cy + 2 - size * 0.65, { fontSize: u(size * 0.87), lineHeight: u(size * 1.3), whiteSpace: "nowrap", ...extra });
const cline = (cx: number, cy: number, size: number, extra: CSSProperties = {}): CSSProperties =>
  line(cx, cy, size, { transform: "translateX(-50%)", textAlign: "center", ...extra });

const INK = "#042D18";
const GREEN = "#4C8A1F";
const CARD_X = [0, 287, 572, 859, 1145];
const CARD_W = 271;

/* eslint-disable @next/next/no-img-element -- fixed-size design crops */

/** Five other products of the catalogue: the current product's category first, then the rest in catalogue order */
export default function ProductExplore({
  currentTitle = "",
  currentSlug = "",
  currentCategory = "",
}: {
  currentTitle?: string;
  currentSlug?: string;
  currentCategory?: string;
}) {
  const { products, ready } = useCatalogProducts();
  // Heading shared by every product page (Admin → Pages & CMS → Products → Product Page)
  const texts = useProductPageTexts();
  const others = products.filter((p) => p.slug !== currentSlug && p.title.toLowerCase() !== currentTitle.trim().toLowerCase());
  const sameCategory = (p: Product) => !!currentCategory && p.category.toLowerCase() === currentCategory.toLowerCase();
  const cards = [...others.filter(sameCategory), ...others.filter((p) => !sameCategory(p))].slice(0, 5).map((p) => ({
    key: p.id,
    title: p.title,
    tag: p.category,
    tagIcon: tagIconFor(p.category),
    mediaOverrides: p.mediaOverrides,
    text: p.description,
    image: p.imageSrc,
    href: `/products/${p.slug}`,
  }));
  if (!cards.length) return null;
  /** Two lines at most, ending in "…" when longer */
  const clamp = (lines: number): CSSProperties => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: lines, overflow: "hidden" });

  const viewBtn: CSSProperties = {
    background: "linear-gradient(90deg,#6AA721 0%,#55901A 50%,#3D6F0A 100%)",
    boxShadow: "0 3px 6px rgba(61,111,10,0.3), inset 0 1px 0 rgba(255,255,255,0.25)",
  };

  return (
    <section
      aria-labelledby="explore-title"
      aria-busy={!ready}
      className={`${poppins.className} w-full bg-white transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
    >
      {/* ================= Desktop ================= */}
      <div className="mx-auto hidden max-w-[1440px] px-12 xl:block">
        <div style={{ containerType: "inline-size", width: "100%", margin: "0 auto" }}>
          <div className="relative" style={{ "--eu": "calc(100cqw / 1416)", height: u(486) } as CSSProperties}>
            {/* Heading */}
            <span aria-hidden style={at(616, 28, { width: u(57), height: u(2), background: "#B1CD7C" })} />
            <ProductMedia slot="explore-artwork"><img src="/explore-v2/leaf.png" alt="" style={at(682, 6, { width: u(52), height: u(32) })} /></ProductMedia>
            <span aria-hidden style={at(744, 28, { width: u(54), height: u(2), background: "#B1CD7C" })} />
            <span aria-hidden style={at(258, 64, { width: u(80), height: u(2), background: "linear-gradient(90deg,rgba(177,205,124,0),#8DB64F)" })} />
            <span aria-hidden style={at(1078, 64, { width: u(80), height: u(2), background: "linear-gradient(90deg,#8DB64F,rgba(177,205,124,0))" })} />
            <h2 id="explore-title" className={`${poppins.className} font-semibold`} style={cline(708, 64, 32, { color: INK, margin: 0, letterSpacing: "-0.01em", fontSize: u(27) })}>
              {texts.exploreTitle} <span style={{ color: GREEN }}>{texts.exploreHighlight}</span>
            </h2>
            <p className="font-medium" style={cline(706, 96, 17, { color: "#444", margin: 0, fontSize: u(14.5) })}>
              {texts.exploreDescription}
            </p>

            {cards.map((c, i) => {
              const x = CARD_X[i];
              return (
                <article
                  key={c.key}
                  style={at(x, 140, {
                    width: u(CARD_W),
                    height: u(324),
                    borderRadius: u(18),
                    background: "linear-gradient(180deg,#FCFBF5 0%,#FBF9EF 55%,#FAF7ED 100%)",
                    boxShadow: `0 ${u(4)} ${u(12)} rgba(60,70,40,0.1), 0 ${u(1)} ${u(2)} rgba(60,70,40,0.05)`,
                  })}
                >
                  <span
                    className="font-medium"
                    title={c.tag}
                    style={at(13, 11, {
                      minHeight: u(24),
                      maxWidth: u(CARD_W - 26),
                      display: "flex",
                      alignItems: "center",
                      gap: u(5),
                      padding: `${u(3)} ${u(12)} ${u(3)} ${u(10)}`,
                      borderRadius: u(12),
                      background: "#E8F1D6",
                      fontSize: u(11.8),
                      lineHeight: u(14),
                      color: "#1B4D12",
                      zIndex: 1,
                    })}
                  >
                    <ProductMedia slot="explore-category" overrides={c.mediaOverrides ?? {}}><img src={c.tagIcon} alt="" className="mix-blend-multiply" style={{ width: u(16), height: u(16), flexShrink: 0 }} /></ProductMedia>
                    {/* a long category name takes a second line rather than being cut */}
                    <span>{c.tag}</span>
                  </span>
                  {/* The product's photo in the picture's place, whole (a tall bottle over a blurred copy of itself) */}
                  <div style={at(12, 42, { width: u(CARD_W - 24), height: u(142), overflow: "hidden", borderRadius: u(12) })}>
                    <ProductPhoto src={c.image} alt={c.title} sizes="260px" frameRatio={(CARD_W - 24) / 142} />
                  </div>
                  {/* Name: up to two lines, centred on the design's title line */}
                  <div style={at(12, 187, { width: u(CARD_W - 24), height: u(42), display: "flex", alignItems: "center", justifyContent: "center" })}>
                    {/* a very long name a little smaller, so all of it fits the two lines */}
                    <h3 className="font-semibold" style={{ ...clamp(2), color: INK, margin: 0, fontSize: u(c.title.length > 44 ? 14 : 16), lineHeight: u(20), letterSpacing: "-0.01em", textAlign: "center" }}>
                      {c.title}
                    </h3>
                  </div>
                  <div style={at(12, 232, { width: u(CARD_W - 24), textAlign: "center" })}>
                    <p className="font-medium" style={{ ...clamp(2), fontSize: u(12.5), lineHeight: u(17.5), color: "#4A4A4A", margin: 0 }}>
                      {c.text}
                    </p>
                  </div>
                  <Link
                    href={c.href}
                    className="group font-medium text-white transition-[filter] hover:brightness-110"
                    style={at(53, 274, {
                      ...viewBtn,
                      width: u(165),
                      height: u(34),
                      borderRadius: u(17),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: u(6),
                      fontSize: u(13),
                    })}
                  >
                    <span>View Product</span>
                    <ProductMedia slot="explore-arrow"><ArrowRight className="transition-transform group-hover:translate-x-0.5" style={{ width: u(14), height: u(14) }} strokeWidth={2.2} /></ProductMedia>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= Mobile / tablet ================= */}
      <div className="px-4 py-6 sm:px-6 xl:hidden">
        <h2 className={`${poppins.className} text-center text-[22px] font-semibold leading-tight tracking-[-0.01em] sm:text-[26px]`} style={{ color: INK }}>
          {texts.exploreTitle} <span style={{ color: GREEN }}>{texts.exploreHighlight}</span>
        </h2>
        <p className="mt-1 text-center text-[13.5px] font-medium text-[#444] sm:text-[14.5px]">{texts.exploreDescription}</p>
        <div className="mt-6 flex snap-x gap-4 overflow-x-auto pb-3 [scrollbar-width:none]">
          {cards.map((c) => (
            <article key={c.key} className="flex w-[240px] shrink-0 snap-start flex-col items-center rounded-[18px] bg-[linear-gradient(180deg,#FCFBF5,#FAF7ED)] p-3.5 text-center shadow-[0_4px_12px_rgba(60,70,40,0.1)]">
              <span title={c.tag} className="flex max-w-full items-center gap-1.5 self-start rounded-[12px] bg-[#E8F1D6] py-0.5 pl-2 pr-2.5 text-left text-[11.5px] font-medium leading-[1.3] text-[#1B4D12]">
                <ProductMedia slot="explore-category" overrides={c.mediaOverrides ?? {}}><img src={c.tagIcon} alt="" className="h-[16px] w-[16px] shrink-0 mix-blend-multiply" /></ProductMedia>
                <span>{c.tag}</span>
              </span>
              <div className="relative mt-1.5 h-[145px] w-full overflow-hidden rounded-[12px]">
                <ProductPhoto src={c.image} alt={c.title} sizes="212px" frameRatio={212 / 145} />
              </div>
              <h3 className="mt-1.5 line-clamp-3 text-[16px] font-semibold leading-[1.25] tracking-[-0.01em]" style={{ color: INK }}>{c.title}</h3>
              <p className="mt-1 line-clamp-2 text-[12.5px] font-medium leading-[1.35] text-[#4A4A4A]">{c.text}</p>
              <div className="flex-1" />
              <Link href={c.href} className="mt-3 flex h-[34px] w-[155px] items-center justify-center gap-1.5 rounded-full text-[13px] font-medium text-white shadow-sm" style={viewBtn}>
                View Product <ProductMedia slot="explore-arrow"><ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} /></ProductMedia>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
