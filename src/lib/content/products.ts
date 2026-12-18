"use client";

import { createCmsPage } from "@/lib/content/createCmsPage";

export const DEFAULT_USAGE_GUIDE_IMAGE = "/product-v2/guide-combined.webp";

/** Page texts for "/products" (Admin → Pages & CMS → Products). The product list itself is separate. */
export interface ProductsContent {
  hero: {
    breadcrumbHomeLabel: string;
    breadcrumbHomeHref: string;
    breadcrumbCurrentLabel: string;
    titleLine1: string;
    titleHighlight: string;
    description: string;
    buttonLabel: string;
    buttonLink: string;
    image: string;
    imageAlt: string;
  } | null;
  categoryFilter: { allLabel: string; searchPlaceholder: string; note: string } | null;
  catalog: {
    heading: string;
    description: string;
    viewDetailsLabel: string;
    loadMoreLabel: string;
    initialCount: number;
    loadMoreStep: number;
    emptyMessage: string;
    footnote: string;
  } | null;
  /** Every product's own page (/products/<slug>): the texts that are the same for all products */
  productPage: {
    /** One per line, "Bold part | second line" (icons follow the order: delivery, packaging, payment, returns) */
    featureBullets: string;
    deliveryTitle: string;
    deliveryDescription: string;
    deliveryPlaceholder: string;
    deliveryButtonLabel: string;
    /** "{pin}" is replaced by the PIN code entered */
    deliveryMessage: string;
    whyChooseTitle: string;
    whyChooseBullets: string;
    guidanceTitle: string;
    guidanceDescription: string;
    guidanceButtonLabel: string;
    trustTitle: string;
    trustBullets: string;
    phone: string;
    email: string;
    noReviewsText: string;
    reviewsDescription: string;
    guideHeading: string;
    guideImage: string;
    exploreTitle: string;
    exploreHighlight: string;
    exploreDescription: string;
  } | null;
  guidance: {
    headingLine1: string;
    headingHighlight: string;
    description: string;
    image: string;
    imageAlt: string;
    badgeTitle: string;
    badgeSubtitle: string;
    pointsImage: string;
    pointsImageAlt: string;
  } | null;
  enquiryForm: {
    heading: string;
    description: string;
    nameLabel: string;
    namePlaceholder: string;
    mobileLabel: string;
    mobilePlaceholder: string;
    productLabel: string;
    productPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    buttonLabel: string;
    contactLabel: string;
    contactLink: string;
    successTitle: string;
    successMessage: string;
  } | null;
  faq: {
    eyebrow: string;
    headingLine1: string;
    headingLine2: string;
    items: { question: string; answer: string }[];
  } | null;
  cta: { heading: string; subtitle: string; buttonLabel: string; buttonLink: string } | null;
}

const IMG = "/product/vaidhyashala_product_page_images";

export const defaultProducts: ProductsContent = {
  hero: {
    breadcrumbHomeLabel: "Home",
    breadcrumbHomeHref: "/",
    breadcrumbCurrentLabel: "Products",
    titleLine1: "Ayurveda for your",
    titleHighlight: "everyday care.",
    description: "Explore Ayurvedic preparations, therapy oils and wellness essentials. Ask our team about product details and availability.",
    buttonLabel: "Explore the Catalogue",
    buttonLink: "#catalogue",
    image: `${IMG}/13_product_page_hero.webp`,
    imageAlt: "Ayurveda for your everyday care - Vaidhyashala product collection",
  },
  categoryFilter: {
    allLabel: "All Products",
    searchPlaceholder: "Search products or categories",
    note: "Illustrative catalogue — product names, packs and availability to be confirmed.",
  },
  catalog: {
    heading: "Explore our product range.",
    description: "A curated selection of Ayurvedic preparations, therapy oils and wellness essentials to complement your health journey.",
    viewDetailsLabel: "View Details",
    loadMoreLabel: "Load More Products",
    initialCount: 12,
    loadMoreStep: 4,
    emptyMessage: "No products found matching your criteria.",
    footnote: "Product selection and suitability depend on individual needs and doctor guidance.",
  },
  productPage: {
    featureBullets: "Fast Delivery | (2–5 Days)\nSecure | Packaging\nMultiple | Payment Options\nEasy | Returns*",
    deliveryTitle: "Check Delivery",
    deliveryDescription: "Enter your PIN code to check delivery availability in your area.",
    deliveryPlaceholder: "Enter PIN Code",
    deliveryButtonLabel: "Check",
    deliveryMessage: "Thanks! Our team will confirm delivery to {pin} with your order.",
    whyChooseTitle: "Why Choose Vaidhyashala?",
    whyChooseBullets: "Authentic Ayurvedic Formulation\nHigh-Quality, Natural Ingredients\nSafe for Daily Use\nTrusted for Long-Term Wellness",
    guidanceTitle: "Need Guidance?",
    guidanceDescription: "Consult our Ayurvedic Experts for personalized advice.",
    guidanceButtonLabel: "Book a Consultation",
    trustTitle: "Your Trust, Our Commitment",
    trustBullets: "Genuine Ayurvedic Products\nClinic-Backed Quality & Safety\nDedicated Customer Support",
    phone: "+91 98119 79147",
    email: "care@vaidhyashala.com",
    noReviewsText: "No reviews yet.",
    reviewsDescription: "Bought this product? Share your experience with our team at",
    guideHeading: "Product Specifications & Usage Guide",
    guideImage: DEFAULT_USAGE_GUIDE_IMAGE,
    exploreTitle: "Explore More",
    exploreHighlight: "Ayurvedic Essentials",
    exploreDescription: "Discover wellness products that complement your healing journey.",
  },
  guidance: {
    headingLine1: "Choose with the right",
    headingHighlight: "guidance.",
    description: "Our team can help with product information, availability and appropriate consultation.",
    image: `${IMG}/14_product_guidance_consultation.webp`,
    imageAlt: "Doctor consultation for Ayurvedic medicine",
    badgeTitle: "Ayurvedic Consultation",
    badgeSubtitle: "Qualified Ayurvedic Doctors & Practitioners",
    pointsImage: `${IMG}/pr1.webp`,
    pointsImageAlt: "Product information, Pack & availability, Doctor guidance",
  },
  enquiryForm: {
    heading: "Enquire about a product.",
    description: "Share your details and our team will get back to you with information about the product, packs and availability.",
    nameLabel: "Your name *",
    namePlaceholder: "Enter your name",
    mobileLabel: "Mobile number *",
    mobilePlaceholder: "Enter your mobile number",
    productLabel: "Product of interest *",
    productPlaceholder: "e.g. Ayurvedic Tablets, Hair Care Oil",
    messageLabel: "Message (optional)",
    messagePlaceholder: "Tell us what you would like to know...",
    buttonLabel: "Send Product Enquiry",
    contactLabel: "Contact the Clinic",
    contactLink: "/contact",
    successTitle: "Thank you for your enquiry.",
    successMessage: "Our team will contact you shortly with product information and availability.",
  },
  faq: {
    eyebrow: "FAQs",
    headingLine1: "Common questions",
    headingLine2: "about our products.",
    items: [
      {
        question: "Are all products available at the clinic?",
        answer: "Contact our team to confirm the current product range and availability.",
      },
      {
        question: "How can I get product information?",
        answer: "Our Ayurvedic doctors and clinic staff can provide detailed formulation information, usage, and dosage guidance.",
      },
      {
        question: "Do I need advice before using Ayurvedic medicines?",
        answer: "Yes, we always recommend consulting an Ayurvedic physician before beginning any classical medicines or treatments.",
      },
    ],
  },
  cta: {
    heading: "Looking for a specific product?",
    subtitle: "Ask our team for information on availability and suitability.",
    buttonLabel: "Ask Our Team",
    buttonLink: "/contact",
  },
};

const productsPage = createCmsPage<ProductsContent>(
  "products",
  defaultProducts,
);
export const ProductsProvider = productsPage.Provider;
export const useProductsPage = productsPage.usePage;

type ProductPageTexts = NonNullable<ProductsContent["productPage"]>;

/** The product page's shared texts: each one the admin left empty (or the whole section turned off) shows the default */
export function useProductPageTexts(): ProductPageTexts {
  const { productPage } = useProductsPage();
  const defaults = defaultProducts.productPage as ProductPageTexts;
  return Object.fromEntries(
    (Object.keys(defaults) as (keyof ProductPageTexts)[]).map((k) => [k, productPage?.[k]?.trim() ? productPage[k] : defaults[k]]),
  ) as ProductPageTexts;
}

/** Lines of a multi-line admin field, empty ones left out */
export const linesOf = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
