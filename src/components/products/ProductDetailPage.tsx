"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { API_BASE } from "@/lib/api";
import { ApiProduct, fetchCatalog } from "@/lib/catalog";
import { allProducts, fromApi, productForSlug, type Product } from "@/components/products/ProductCatalog";
import { slugify } from "@/lib/builtinProducts";
import ProductDetailView from "@/components/products/ProductDetailView";

/** One product's page: "/products/<slug>". Admin product first, then the built-in list (unless the admin hid it). */
export default function ProductDetailPage({ slug, initialApiProduct }: { slug: string; initialApiProduct?: ApiProduct | null }) {
  const [product, setProduct] = useState<Product | null | undefined>(() => {
    if (initialApiProduct) return fromApi(initialApiProduct);
    const found = allProducts.find((p) => p.slug === slugify(slug));
    if (found) return found;
    if (initialApiProduct === null) return null;
    return undefined;
  });
  // The built-in copy is in the page's HTML but stays hidden until the admin's version has loaded, so it does not flash
  const [ready, setReady] = useState(initialApiProduct !== undefined);

  useEffect(() => {
    if (initialApiProduct !== undefined) return;
    const controller = new AbortController();
    // A slow API: show the built-in copy after a while (replaced if the admin's version still arrives)
    const timer = setTimeout(() => setReady(true), 4000);
    const show = (p: Product | null) => {
      clearTimeout(timer);
      setProduct(p);
      setReady(true);
    };
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/website/products/${encodeURIComponent(slug)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data) return show(fromApi(json.data as ApiProduct));
        }
        // Not in the admin's list under this slug: the website's own copy, unless the admin has it or has hidden it
        const catalog = await fetchCatalog(controller.signal);
        if (controller.signal.aborted) return;
        show(productForSlug(slug, catalog));
      } catch {
        if (controller.signal.aborted) return;
        show(productForSlug(slug, null));
      }
    })();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug, initialApiProduct]);

  if (product === undefined) {
    return <div className="min-h-[60vh] bg-[#FAF8F3]" aria-busy="true" />;
  }
  if (product === null) {
    return (
      <div className="min-h-[50vh] bg-[#FAF8F3] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-serif text-[28px] text-[#0D3226]">Product not found</h1>
        <Link href="/products" className="rounded-lg bg-[#0D382B] px-5 py-3 text-[14px] font-semibold text-white">
          Back to all products
        </Link>
      </div>
    );
  }

  return (
    <div aria-busy={!ready} className={`transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}>
      <ProductDetailView
        product={{
          id: product.id,
          mediaOverrides: product.mediaOverrides,
          title: product.title,
          category: product.category,
          categoryTag: product.categoryTag,
          shortDescription: product.detail?.shortDescription || product.description,
          description: product.detail?.description || product.searchText,
          productType: product.detail?.productType,
          packOptions: product.detail?.packOptions,
          availability: product.detail?.availability,
          price: product.detail?.price,
          mrp: product.detail?.mrp,
          slug: product.slug,
          productInfo: product.detail?.productInfo,
          directions: product.detail?.directions,
          usageNotes: product.detail?.usageNotes,
          imageAlt: product.detail?.imageAlt,
          images: product.detail?.gallery ?? [product.imageSrc],
          guideImage: product.guideImage,
          defaultGuideImage: product.defaultGuideImage,
          video: product.detail?.video,
          howToSteps: product.detail?.howToSteps,
          keyIngredients: product.detail?.keyIngredients,
          precautions: product.detail?.precautions,
          netQuantity: product.detail?.netQuantity,
          formulationType: product.detail?.formulationType,
          manufacturer: product.detail?.manufacturer,
          shelfLife: product.detail?.shelfLife,
          batchExpiry: product.detail?.batchExpiry,
          countryOfOrigin: product.detail?.countryOfOrigin,
          additionalSpecifications: product.detail?.additionalSpecifications,
          benefits: product.detail?.benefits,
          rating: product.detail?.rating,
          reviewCount: product.detail?.reviewCount,
          happyCustomers: product.detail?.happyCustomers,
          aboutImage: product.detail?.aboutImage,
        }}
      />
    </div>
  );
}
