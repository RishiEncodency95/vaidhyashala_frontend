import { API_BASE } from "@/lib/api";

export interface ApiProduct {
  mediaOverrides?: Record<string, string>;
  _id: string;
  title: string;
  slug: string;
  category?: { name?: string; slug?: string } | null;
  shortDescription?: string;
  description?: string;
  productType?: string;
  packOptions?: string;
  availability?: string;
  price?: number;
  mrp?: number;
  productInfo?: string;
  directions?: string;
  usageNotes?: string;
  image?: string;
  imageAlt?: string;
  galleryImage1?: string;
  galleryImage2?: string;
  galleryImage3?: string;
  video?: string;
  howToStep1?: string;
  howToStep2?: string;
  howToStep3?: string;
  additionalHowToSteps?: string;
  guideImage?: string;
  keyIngredients?: string;
  precautions?: string;
  netQuantity?: string;
  formulationType?: string;
  manufacturer?: string;
  shelfLife?: string;
  batchExpiry?: string;
  countryOfOrigin?: string;
  additionalSpecifications?: string;
  /** One per line: badges under the title (first three) and the Benefits tab */
  benefits?: string;
  rating?: number;
  reviewCount?: number;
  happyCustomers?: string;
  aboutImage?: string;
}

export interface ApiTestimonial {
  _id: string;
  name: string;
  category: string;
  quote: string;
  photo?: string;
  isSample?: boolean;
  isFeatured?: boolean;
}

async function getData<T>(path: string, signal?: AbortSignal): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, { cache: "no-store", signal });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

/** Active products; null if the API is unreachable */
export async function fetchProducts(signal?: AbortSignal): Promise<ApiProduct[] | null> {
  const data = await getData<{ items?: ApiProduct[] }>("/website/products", signal);
  return data?.items ?? null;
}

/** Match keys (productKey) of what the admin has hidden: turned-off products and hidden categories */
export interface HiddenKeys {
  products: string[];
  categories: string[];
}

/** Active products and what the admin has hidden; null if the API is unreachable */
export async function fetchCatalog(signal?: AbortSignal): Promise<{ items: ApiProduct[]; hidden: HiddenKeys } | null> {
  const data = await getData<{ items?: ApiProduct[]; hidden?: Partial<HiddenKeys> }>("/website/products", signal);
  if (!data) return null;
  return {
    items: data.items ?? [],
    hidden: { products: data.hidden?.products ?? [], categories: data.hidden?.categories ?? [] },
  };
}

/** One product by slug or id; null if not found or unreachable */
export async function fetchProduct(slug: string, signal?: AbortSignal): Promise<ApiProduct | null> {
  return getData<ApiProduct>(`/website/products/${encodeURIComponent(slug)}`, signal);
}

/** Visible testimonial cards; null if the API is unreachable */
export async function fetchTestimonials(signal?: AbortSignal): Promise<ApiTestimonial[] | null> {
  const data = await getData<{ items?: ApiTestimonial[] }>("/website/testimonials", signal);
  return data?.items ?? null;
}

/** The featured testimonial; null if none or the API is unreachable */
export async function fetchFeaturedTestimonial(signal?: AbortSignal): Promise<ApiTestimonial | null> {
  return getData<ApiTestimonial>("/website/testimonials/featured", signal);
}
