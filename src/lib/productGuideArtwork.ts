import { DEFAULT_USAGE_GUIDE_IMAGE } from "@/lib/content/products";

// Use the canonical built-in slug so existing Admin aliases match the same artwork.
const PRODUCTS_WITH_ARTWORK = new Set([
  "diabetic-care-juice",
  "triphala-juice",
  "aloe-vera-wheatgrass-juice",
  "noni-juice",
  "kalp-amrit-juice",
  "cholesterol-reduction-powerful-heart-juice",
  "women-glow-herbal-juice",
  "kidney-gall-stone-crusher-juice",
  "acacia-honey",
  "jamun-honey",
  "tulsi-honey",
  "wild-forest-honey",
  "ashwagandha-honey",
  "kesar-shilajit-honey",
  "shilajit-cinnamon-honey",
  "gulkand-classic",
  "gulkand-honey",
  "gulkand-dry-fruits",
  "gulkand-paan-mukhwaas",
  "haldiveda-turmeric-latte-blend",
]);

export function productGuideArtwork(slug?: string) {
  if (!slug || !PRODUCTS_WITH_ARTWORK.has(slug)) return undefined;
  return slug === "diabetic-care-juice" ? DEFAULT_USAGE_GUIDE_IMAGE : `/product-v2/usage-guide/${slug}.webp`;
}
