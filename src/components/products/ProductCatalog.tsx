"use client";

import ProductPhoto from "@/components/products/ProductPhoto";
import React, { useState, useMemo, useEffect } from "react";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { useProductsPage } from "@/lib/content/products";
import { assetUrl } from "@/lib/api";
import { ApiProduct, fetchCatalog, type HiddenKeys } from "@/lib/catalog";
import Link from "next/link";
import { ProductMedia } from "@/components/products/ProductMedia";
import { builtinCategoryNames, builtinProducts, keysOf, productKey, slugify } from "@/lib/builtinProducts";
import { productGuideArtwork } from "@/lib/productGuideArtwork";

export interface Product {
  mediaOverrides?: Record<string, string>;
  id: string;
  slug: string;
  title: string;
  categoryTag: string;
  category: string;
  description: string;
  searchText: string;
  imageSrc: string;
  guideImage?: string;
  defaultGuideImage?: string;
  /** Only set for products from the admin */
  detail?: {
    shortDescription?: string;
    /** The popup's paragraph (the card shows the short description) */
    description?: string;
    productType?: string;
    packOptions?: string;
    availability?: string;
    price?: number;
    mrp?: number;
    productInfo?: string;
    directions?: string;
    usageNotes?: string;
    imageAlt?: string;
    gallery: string[];
    /** Uploaded video or YouTube link, shown after the pictures */
    video?: string;
    howToSteps: string[];
    keyIngredients?: string;
    precautions?: string;
    netQuantity?: string;
    formulationType?: string;
    manufacturer?: string;
    shelfLife?: string;
    batchExpiry?: string;
    countryOfOrigin?: string;
    additionalSpecifications?: string;
    benefits?: string;
    rating?: number;
    reviewCount?: number;
    happyCustomers?: string;
    aboutImage?: string;
  };
}

const GUIDANCE_IMAGE = "/product/vaidhyashala_product_page_images/14_product_guidance_consultation.webp";

const categoryNames = builtinCategoryNames;
const PHOTO_FIELDS = ["image", "galleryImage1", "galleryImage2", "galleryImage3"] as const;

/** Fields of a product the website ships with, used where the admin's copy leaves one empty */
const DEFAULTABLE = [
  "shortDescription", "description", "productType", "packOptions", "availability", "productInfo", "directions",
  "usageNotes", "imageAlt", "howToStep1", "howToStep2",
  "howToStep3", "keyIngredients", "precautions", "netQuantity", "formulationType", "manufacturer", "shelfLife",
  "batchExpiry", "countryOfOrigin",
] as const;

/** The website's own copy of a product, matched by slug or name ("Vaidyashala Noni Juice" = "noni-juice") */
const builtinFor = (p: ApiProduct) => {
  const keys = new Set(keysOf(p));
  return builtinProducts.find((b) => keysOf(b).some((k) => keys.has(k)));
};

/** Map the admin product to a storefront card and its details. */
export const fromApi = (raw: ApiProduct): Product => {
  const bundled = builtinFor(raw);
  const p: ApiProduct = { ...raw };
  if (bundled) {
    for (const key of DEFAULTABLE) if (!p[key]?.trim()) p[key] = bundled[key];
  }
  const name = p.category?.name || bundled?.category || "";
  // Price and M.R.P.: the admin's when set, otherwise the website's own (the herbal juices: ₹699). The checkout charges it the same way
  const price = Number(p.price) > 0 ? Number(p.price) : bundled?.price ?? 0;
  const mrp = Number(p.mrp) > 0 ? Number(p.mrp) : bundled?.mrp ?? 0;
  const text = p.shortDescription || p.description || "";
  // Use the saved gallery as a whole so optional slots cleared in the admin stay empty.
  const photoSource = PHOTO_FIELDS.some((key) => raw[key]?.trim()) ? raw : bundled;
  const gallery = Array.from(new Set(PHOTO_FIELDS.map((key) => assetUrl(photoSource?.[key]?.trim())).filter(Boolean)));
  if (gallery.length === 0) gallery.push(GUIDANCE_IMAGE);
  const imageSrc = gallery[0];
  return {
    id: p._id,
    slug: p.slug || slugify(p.title),
    title: p.title,
    categoryTag: name.toUpperCase(),
    category: name,
    description: text,
    searchText: [p.shortDescription, p.description, p.productType].filter(Boolean).join(" "),
    imageSrc,
    mediaOverrides: p.mediaOverrides,
    guideImage: assetUrl(p.guideImage?.trim()),
    defaultGuideImage: productGuideArtwork(bundled?.slug),
    detail: {
      shortDescription: p.shortDescription,
      description: p.description || p.shortDescription,
      productType: p.productType,
      packOptions: p.packOptions,
      availability: p.availability,
      price,
      mrp,
      productInfo: p.productInfo,
      directions: p.directions,
      usageNotes: p.usageNotes,
      imageAlt: p.imageAlt,
      gallery,
      video: assetUrl(p.video?.trim()),
      howToSteps: [
        p.howToStep1,
        p.howToStep2,
        p.howToStep3,
        ...(p.additionalHowToSteps?.split("\n") ?? []),
      ].map((step) => step?.trim() ?? "").filter(Boolean),
      keyIngredients: p.keyIngredients,
      precautions: p.precautions,
      netQuantity: p.netQuantity,
      formulationType: p.formulationType,
      manufacturer: p.manufacturer,
      shelfLife: p.shelfLife,
      batchExpiry: p.batchExpiry,
      countryOfOrigin: p.countryOfOrigin,
      additionalSpecifications: p.additionalSpecifications,
      benefits: p.benefits,
      rating: Number(p.rating) || 0,
      reviewCount: Number(p.reviewCount) || 0,
      happyCustomers: p.happyCustomers,
      aboutImage: assetUrl(p.aboutImage?.trim()),
    },
  };
};

/** The products the website ships with, shown until the admin's list loads (or when it cannot be reached) */
export const allProducts: Product[] = builtinProducts.map((b) =>
  fromApi({ ...b, _id: `builtin-${b.slug}`, category: { name: b.category, slug: slugify(b.category) } }),
);

/**
 * The website's products: the admin's, then each built-in product that is not in the admin's list (by slug or name)
 * and that the admin has not hidden (turned off, or in a hidden category). Built-in ones can be shown but not ordered
 * until they are saved in the admin.
 */
export const withBuiltins = (catalog: { items: ApiProduct[]; hidden: HiddenKeys }): Product[] => {
  const taken = new Set([...catalog.items.flatMap(keysOf), ...catalog.hidden.products]);
  const hiddenCategories = new Set(catalog.hidden.categories);
  const missing = builtinProducts
    .map((b, i) => ({ b, product: allProducts[i] }))
    .filter(({ b }) => !keysOf(b).some((k) => taken.has(k)) && !hiddenCategories.has(productKey(b.category)))
    .map(({ product }) => product);
  return [...catalog.items.map(fromApi), ...missing];
};

/** How long to wait for the admin's list before showing the built-in one (slow API) */
const CATALOG_WAIT_MS = 4000;

/**
 * The website's products from the API (see withBuiltins); the built-in list if it cannot be reached.
 * `ready` is false while the admin's list is loading: hide the cards until then, so the built-in text and pictures do not
 * flash before the admin's changes on every visit.
 */
export function useCatalogProducts(): { products: Product[]; loaded: boolean; ready: boolean } {
  const [live, setLive] = useState<Product[] | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => setGaveUp(true), CATALOG_WAIT_MS);
    fetchCatalog(controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      clearTimeout(timer);
      if (data) setLive(withBuiltins(data));
      else setGaveUp(true);
    });
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);
  return { products: live ?? allProducts, loaded: live !== null, ready: live !== null || gaveUp };
}

/**
 * The website's product for a URL slug, as the catalogue shows it (admin's first, hidden ones left out).
 * An old link to a built-in product that the admin saved under another slug opens the admin's product.
 */
export const productForSlug = (slug: string, catalog: { items: ApiProduct[]; hidden: HiddenKeys } | null): Product | null => {
  const wanted = slugify(slug);
  if (!catalog) return allProducts.find((p) => p.slug === wanted) ?? null;
  const direct = withBuiltins(catalog).find((p) => p.slug === wanted);
  if (direct) return direct;
  const builtin = builtinProducts.find((b) => b.slug === wanted);
  if (!builtin) return null;
  const keys = new Set(keysOf(builtin));
  const saved = catalog.items.find((item) => keysOf(item).some((k) => keys.has(k)));
  return saved ? fromApi(saved) : null;
};

export default function ProductCatalog() {
  const { catalog, categoryFilter } = useProductsPage();
  const { products, loaded, ready } = useCatalogProducts();
  const names = loaded ? Array.from(new Set(products.map((p) => p.category).filter(Boolean))) : categoryNames;
  const allLabel = categoryFilter?.allLabel || "All Products";
  const categories = [allLabel, ...names];
  // "" means "All", so the selection survives the label being changed in the admin
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [shown, setShown] = useState<number | null>(null);
  const visibleCount = shown ?? catalog?.initialCount ?? 12;

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "" ||
        product.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        searchQuery.trim() === "" ||
        product.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.searchText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  if (!catalog) return null;

  return (
    <section id="catalogue" className="w-full bg-[#FAF8F3] pt-6 sm:pt-7 pb-8 sm:pb-10 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Filter Bar & Search Input (Single Row) */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {categories.map((cat) => {
              const value = cat === allLabel ? "" : cat;
              const isActive = selectedCategory === value;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(value)}
                  className={`rounded-full px-4 py-1.5 sm:py-2 text-[13.5px] font-medium transition-all ${isActive
                    ? "bg-[#0D3226] text-white shadow-2xs font-semibold"
                    : "border border-[#DFD7CB] bg-white text-[#55645C] hover:border-[#0D3226] hover:text-[#0D3226]"
                    }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Search Input (Soft rounded rectangle with magnifying glass) */}
          <div className="relative w-full sm:w-[260px] lg:w-[280px] flex-shrink-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8C988F]" />
            <input
              type="text"
              placeholder={categoryFilter?.searchPlaceholder ?? ""}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-[#D5CDC0] bg-white pl-9.5 pr-3.5 py-1.5 sm:py-2 text-[13px] text-[#22332A] placeholder-[#8C988F] focus:border-[#0D3226] focus:outline-none"
            />
          </div>
        </div>

        {/* Caption directly below tabs */}
        <p className="text-[12px] sm:text-[12.5px] italic text-[#8C988F] mt-2 mb-6 sm:mb-7">
          {categoryFilter?.note}
        </p>

        {/* Section Heading & Subtitle Row */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 sm:pb-7">
          <div>
            <h2 className="font-serif text-[32px] sm:text-[38px] lg:text-[42px] font-medium leading-[1.14] text-[#0D3226]">
              {catalog.heading}
            </h2>
          </div>
          <p className="text-[14.5px] sm:text-[15px] font-medium leading-[1.6] text-[#4A5950] max-w-lg md:text-right">
            {catalog.description}
          </p>
        </div>

        {/* 12 Product Cards Grid */}
        <div
          aria-busy={!ready}
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          {filteredProducts.slice(0, visibleCount).map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="group flex flex-col transition-all duration-200 cursor-pointer"
            >
              {/* Product Image Frame */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E6DFD1] bg-[#F3EDE2] shadow-2xs">
                <ProductPhoto
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  src={product.imageSrc}
                  alt={product.title}
                  frameRatio={4 / 3}
                  className="transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              {/* Eyebrow Category */}
              <span className="mt-3 text-[11.5px] sm:text-[12px] font-semibold tracking-[1.4px] uppercase text-[#A58351]">
                {product.categoryTag}
              </span>

              {/* Title */}
              <h3 className="mt-1 font-serif text-[17.5px] sm:text-[18px] font-medium text-[#0D3226] leading-snug group-hover:text-[#184838] transition-colors">
                {product.title}
              </h3>

              {/* Description (exact 2 lines) */}
              <p className="mt-1.5 line-clamp-2 text-[13px] sm:text-[13.5px] font-medium text-[#4A5950] leading-[1.5]">
                {product.description}
              </p>

              {/* Action Link with Gold Underline */}
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-1.5 pb-1 border-b border-[#C5A265] text-[13.5px] sm:text-[14px] font-medium text-[#0D3226] transition-all group-hover:border-[#0D3226] group-hover:text-[#184838]">
                  <span>{catalog.viewDetailsLabel}</span>
                  <ProductMedia slot="catalog-arrow" overrides={product.mediaOverrides}>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </ProductMedia>
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Load More Button */}
        <div className="mt-4 sm:mt-4 flex flex-col items-center justify-center text-center">
          {visibleCount < filteredProducts.length && (
            <button
              onClick={() => setShown(Math.min(visibleCount + catalog.loadMoreStep, filteredProducts.length))}
              className="inline-flex items-center gap-2 rounded-md border border-[#D5CDBC] bg-[#FAF8F3] px-6 py-2.5 text-[14px] font-medium text-[#0D3226] transition-all hover:bg-[#F3ECE0]"
            >
              <span>{catalog.loadMoreLabel}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
          )}
          <p className="mt-2 text-[12px] sm:text-[12.5px] font-medium text-[#7A8880]">
            {catalog.footnote}
          </p>
        </div>
      </div>

    </section>
  );
}
