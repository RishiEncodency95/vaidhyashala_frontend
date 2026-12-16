import { Suspense } from "react";
import type { Metadata } from "next";
import ProductDetailPage from "@/components/products/ProductDetailPage";
import { fetchProducts } from "@/lib/catalog";
import { builtinProducts, slugify } from "@/lib/builtinProducts";

/** Product pages built ahead of time: the admin's products, or the built-in ones if the API is down.
    Products added later are rendered on their first visit. */
export async function generateStaticParams() {
  const items = await fetchProducts();
  const slugs = items?.length ? items.map((p) => p.slug || slugify(p.title)) : builtinProducts.map((p) => slugify(p.title));
  return Array.from(new Set(slugs.filter(Boolean))).map((slug) => ({ slug }));
}

export const metadata: Metadata = { title: "Ayurvedic Products | The Vaidhyashala" };

type Params = Promise<{ slug: string }>;

/* The slug is read inside a <Suspense> boundary, so the page's shell is shown at once on a navigation while the URL's
   slug (unknown for a product added after the build) resolves (Next.js instant navigation) */
export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-white" />}>
      <ProductForSlug params={params} />
    </Suspense>
  );
}

async function ProductForSlug({ params }: { params: Params }) {
  const { slug } = await params;
  return <ProductDetailPage slug={slug} />;
}
