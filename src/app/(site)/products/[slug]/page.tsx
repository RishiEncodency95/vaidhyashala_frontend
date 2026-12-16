import { Suspense } from "react";
import type { Metadata } from "next";
import ProductDetailPage from "@/components/products/ProductDetailPage";
import { fetchProducts } from "@/lib/catalog";
import { builtinProducts, slugify } from "@/lib/builtinProducts";
import { ProductsProvider } from "@/lib/content/products";

/** Product pages built ahead of time: the admin's products and the built-in ones (the website shows those the admin's
    list does not have). Products added later are rendered on their first visit. */
export async function generateStaticParams() {
  const items = (await fetchProducts()) ?? [];
  const slugs = [...items.map((p) => p.slug || slugify(p.title)), ...builtinProducts.map((p) => p.slug)];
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
  // The page's shared texts (Admin → Pages & CMS → Products → Product Page)
  return (
    <ProductsProvider>
      <ProductDetailPage slug={slug} />
    </ProductsProvider>
  );
}
