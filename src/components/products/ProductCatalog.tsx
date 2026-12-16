"use client";

import ProductPhoto from "@/components/products/ProductPhoto";
import React, { useState, useMemo, useEffect } from "react";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { useProductsPage } from "@/lib/content/products";
import { assetUrl } from "@/lib/api";
import { ApiProduct, fetchProducts } from "@/lib/catalog";
import Link from "next/link";
import CmsImage from "@/components/common/CmsImage";
import { builtinCategoryNames, builtinProducts, slugify } from "@/lib/builtinProducts";

export interface Product {
  id: string;
  slug: string;
  title: string;
  categoryTag: string;
  category: string;
  description: string;
  searchText: string;
  imageSrc: string;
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
    howToStep1?: string;
    howToStep2?: string;
    howToStep3?: string;
    keyIngredients?: string;
    precautions?: string;
    netQuantity?: string;
    formulationType?: string;
    manufacturer?: string;
    shelfLife?: string;
    batchExpiry?: string;
    countryOfOrigin?: string;
  };
}

const GUIDANCE_IMAGE = "/product/vaidhyashala_product_page_images/14_product_guidance_consultation.webp";

const categoryNames = builtinCategoryNames;

/** Fields of a product the website ships with, used where the admin's copy leaves one empty */
const DEFAULTABLE = [
  "shortDescription", "description", "productType", "packOptions", "availability", "productInfo", "directions",
  "usageNotes", "image", "imageAlt", "galleryImage1", "galleryImage2", "galleryImage3", "howToStep1", "howToStep2",
  "howToStep3", "keyIngredients", "precautions", "netQuantity", "formulationType", "manufacturer", "shelfLife",
  "batchExpiry", "countryOfOrigin",
] as const;

/** The website's own copy of a product, matched by slug or title */
const builtinFor = (p: ApiProduct) => {
  const title = p.title.trim().toLowerCase();
  return builtinProducts.find((b) => (p.slug && b.slug === p.slug) || b.title.toLowerCase() === title);
};

/** Admin product -> card. What the admin filled in wins; an empty field shows the website's own text or picture for it */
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
  const imageSrc = assetUrl(p.image) || GUIDANCE_IMAGE;
  const text = p.shortDescription || p.description || "";
  // Main image, then the popup images the admin added (each picture once)
  const gallery = Array.from(new Set([imageSrc, assetUrl(p.galleryImage1), assetUrl(p.galleryImage2), assetUrl(p.galleryImage3)].filter(Boolean)));
  return {
    id: p._id,
    slug: p.slug || slugify(p.title),
    title: p.title,
    categoryTag: name.toUpperCase(),
    category: name,
    description: text,
    searchText: [p.shortDescription, p.description, p.productType].filter(Boolean).join(" "),
    imageSrc,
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
      howToStep1: p.howToStep1,
      howToStep2: p.howToStep2,
      howToStep3: p.howToStep3,
      keyIngredients: p.keyIngredients,
      precautions: p.precautions,
      netQuantity: p.netQuantity,
      formulationType: p.formulationType,
      manufacturer: p.manufacturer,
      shelfLife: p.shelfLife,
      batchExpiry: p.batchExpiry,
      countryOfOrigin: p.countryOfOrigin,
    },
  };
};

/** The products the website ships with, shown until the admin's list loads (or when it is empty or unreachable) */
export const allProducts: Product[] = builtinProducts.map((b) =>
  fromApi({ ...b, _id: `builtin-${b.slug}`, category: { name: b.category, slug: slugify(b.category) } }),
);

export default function ProductCatalog() {
  const { catalog, categoryFilter } = useProductsPage();
  const [liveProducts, setLiveProducts] = useState<Product[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal).then((items) => {
      if (!controller.signal.aborted && items && items.length) setLiveProducts(items.map(fromApi));
    });
    return () => controller.abort();
  }, []);
  // The admin's list once it loads; the built-in list if the API has nothing or cannot be reached
  const products = liveProducts ?? allProducts;
  const names = liveProducts
    ? Array.from(new Set(liveProducts.map((p) => p.category).filter(Boolean)))
    : categoryNames;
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
                  className={`rounded-full px-4 py-1.5 sm:py-2 text-[13.5px] font-medium transition-all ${
                    isActive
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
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
              <span className="mt-3 text-[11.5px] sm:text-[12px] font-bold tracking-[1.4px] uppercase text-[#A58351]">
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
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Load More Button */}
        <div className="mt-7 sm:mt-9 flex flex-col items-center justify-center text-center">
          <button
            onClick={() => setShown(Math.min(visibleCount + catalog.loadMoreStep, filteredProducts.length))}
            className="inline-flex items-center gap-2 rounded-md border border-[#D5CDBC] bg-[#FAF8F3] px-6 py-2.5 text-[14px] font-medium text-[#0D3226] transition-all hover:bg-[#F3ECE0]"
          >
            <span>{catalog.loadMoreLabel}</span>
            <ChevronDown className="h-4 w-4" />
          </button>
          <p className="mt-2 text-[12px] sm:text-[12.5px] font-medium text-[#7A8880]">
            {catalog.footnote}
          </p>
        </div>
      </div>

    </section>
  );
}
