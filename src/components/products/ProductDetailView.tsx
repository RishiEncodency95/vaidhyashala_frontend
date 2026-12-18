"use client";

import ProductPhoto from "@/components/products/ProductPhoto";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  FlaskConical,
  Headset,
  House,
  Leaf,
  ListChecks,
  MapPin,
  MessageCircleMore,
  Milk,
  Minus,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Stethoscope,
  Truck,
  Users,
  X,
  Zap,
  ArrowRight,
} from "lucide-react";
import { useCart, rupees } from "@/lib/cart";
import CmsImage from "@/components/common/CmsImage";
import PlanConsultationModal from "@/components/consultation/PlanConsultationModal";
import ProductUsageGuide from "@/components/products/ProductUsageGuide";
import ProductTestimonials from "@/components/products/ProductTestimonials";
import ProductExplore from "@/components/products/ProductExplore";
import { poppins } from "@/lib/fonts";
import { adminBenefits, firstSentence, ingredients, netQuantity, productBenefits, productExtras, type BenefitIcon } from "@/lib/productExtras";
import { linesOf, useProductPageTexts } from "@/lib/content/products";

export interface ProductDetailViewProps {
  product?: {
    id?: string;
    title?: string;
    /** Category name as the admin wrote it, e.g. "Ayurvedic Preparations" */
    category?: string;
    categoryTag?: string;
    shortDescription?: string;
    description?: string;
    productType?: string;
    packOptions?: string;
    availability?: string;
    price?: number;
    mrp?: number;
    slug?: string;
    productInfo?: string;
    directions?: string;
    usageNotes?: string;
    imageAlt?: string;
    /** Main image first, then the extra images */
    images?: string[];
    guideImage?: string;
    defaultGuideImage?: string;
    /** Uploaded video file or a YouTube link; shown after the pictures */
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
    /** One per line: badges under the title (first three) and the Benefits tab */
    benefits?: string;
    rating?: number;
    reviewCount?: number;
    happyCustomers?: string;
    aboutImage?: string;
  };
}

/* Icons of the shared lists, in order (Admin → Pages & CMS → Products → Product Page) */
const FEATURE_ICONS = [Truck, ShieldCheck, CreditCard, RefreshCw];
const TRUST_ICONS = [Leaf, Award, Headset];

/** The YouTube video id of a youtube.com / youtu.be link, or "" */
const youTubeId = (url: string) =>
  url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)?.[1] ?? "";

/* Palette sampled from the design */
const GREEN = "#0A3314";
const GREEN_BTN = "linear-gradient(180deg,#17732F 0%,#0D5F26 55%,#0B5924 100%)";
const GOLD_BTN = "linear-gradient(180deg,#FCCC47 0%,#F6BA1E 55%,#EBA900 100%)";

/* eslint-disable @next/next/no-img-element -- small fixed-size design crops */
function BenefitGlyph({ icon }: { icon: BenefitIcon }) {
  const crop = { digestion: "benefit1", bowel: "benefit2", detox: "benefit3" } as const;
  if (icon in crop) {
    return <img src={`/product-v2/${crop[icon as keyof typeof crop]}.png`} alt="" className="h-[44px] w-[51px] object-contain" />;
  }
  const Icon = icon === "doctor" ? Stethoscope : icon === "shield" ? ShieldCheck : Leaf;
  return <Icon className="h-[38px] w-[38px] text-[#2F7D32]" strokeWidth={1.6} />;
}

const TABS = [
  { key: "about", label: "About", icon: BookOpen },
  { key: "benefits", label: "Benefits", icon: Leaf },
  { key: "ingredients", label: "Ingredients", icon: FlaskConical },
  { key: "howto", label: "How to Use", icon: ListChecks },
  { key: "reviews", label: "Reviews", icon: MessageCircleMore },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function ProductDetailView({ product }: ProductDetailViewProps) {
  const router = useRouter();
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [showCartToast, setShowCartToast] = useState(false);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [tab, setTab] = useState<TabKey>("about");
  const [pin, setPin] = useState("");
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [consultOpen, setConsultOpen] = useState(false);
  const thumbsRef = useRef<HTMLDivElement>(null);

  const providedImages = (product?.images ?? []).filter(Boolean);
  const galleryImages = providedImages.length
    ? providedImages
    : ["/product/vaidhyashala_product_page_images/14_product_guidance_consultation.webp"];
  // The video (when the admin added one) comes after the pictures, as the last thumbnail
  const video = product?.video?.trim() || "";
  const ytId = video ? youTubeId(video) : "";
  const mediaCount = galleryImages.length + (video ? 1 : 0);
  const videoIndex = video ? galleryImages.length : -1;
  const showingVideo = activeImageIndex === videoIndex;

  const title = product?.title || "Product";
  const category = product?.category || "";
  const badge = category.replace(/s$/, "");
  const description = product?.description || "";
  const productInfo = product?.productInfo || "";
  const directions =
    product?.directions ||
    "Use as directed by your physician or as indicated on the pack label. Store in a cool, dry place away from direct sunlight.";
  const imageAlt = product?.imageAlt || title;

  const isTriphala = title.toLowerCase().includes("triphala");
  const extras = productExtras(title);
  // Texts shared by every product page (Admin → Pages & CMS → Products → Product Page)
  const texts = useProductPageTexts();
  // Badges under the title and the Benefits tab: the admin's list, else this product's own highlights
  const benefits = adminBenefits(product?.benefits) ?? productBenefits(title, productInfo, description);
  const tagline = product?.shortDescription || (isTriphala ? extras.tagline : "") || firstSentence(description);
  const about = description || extras.about;
  const aboutImage = product?.aboutImage || extras.aboutImage || "";
  // Rating row under the title: only when the admin has set a rating
  const rating = Number(product?.rating) || extras.rating || 0;
  const reviewCount = Number(product?.reviewCount) || extras.reviewCount || 0;
  const happyCustomers = product?.happyCustomers?.trim() || extras.happyCustomers || "";
  const features = linesOf(texts.featureBullets).map((line) => {
    const [a, ...rest] = line.split("|");
    return { a: a.trim(), b: rest.join("|").trim() };
  });
  const phoneHref = `tel:${texts.phone.replace(/[^\d+]/g, "")}`;
  const qtyLabel =
    product?.netQuantity?.trim() ||
    // "Confirm with the clinic" / "Pack size: Confirm with our team" are not a quantity
    (product?.packOptions && !/confirm with/i.test(product.packOptions) ? product.packOptions : "") ||
    netQuantity(productInfo) ||
    extras.netQuantity ||
    "";
  const ingredientList = product?.keyIngredients?.trim()
    ? product.keyIngredients.split("\n").map((l) => l.trim()).filter(Boolean)
    : ingredients(productInfo);

  const price = Number(product?.price) || 0;
  const mrp = Number(product?.mrp) || 0;
  const hasPrice = price > 0;
  const hasDiscount = hasPrice && mrp > price;
  const savings = hasDiscount ? mrp - price : 0;
  const percentOff = hasDiscount ? Math.round((savings / mrp) * 100) : 0;
  // Ordering needs the product saved in the admin (a database id): the checkout charges the price kept there.
  // The website's own copy, shown while the admin has no products, shows its price without the cart.
  const orderable = hasPrice && /^[a-f\d]{24}$/i.test(product?.id ?? "");

  const addToCart = () => {
    if (!orderable || !product?.id) return false;
    add({ id: product.id, slug: product.slug || "", title, image: galleryImages[0], price, mrp: hasDiscount ? mrp : price, subtitle: extras.guideSubtitle || badge, size: qtyLabel }, qty);
    return true;
  };
  const onAdd = () => {
    if (!addToCart()) return;
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);

    // Trigger notification toast
    setShowCartToast(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setShowCartToast(false);
    }, 4500);
  };
  const onBuy = () => {
    if (addToCart()) router.push("/checkout");
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const checkPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setPinMsg({ ok: false, text: "Please enter a valid 6-digit PIN code." });
      return;
    }
    setPinMsg({ ok: true, text: texts.deliveryMessage.replace(/\{pin\}/g, pin) });
  };

  const scrollThumbs = (dir: 1 | -1) => {
    const next = Math.min(mediaCount - 1, Math.max(0, activeImageIndex + dir));
    setActiveImageIndex(next);
    thumbsRef.current?.children[next]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  };

  const tabLabel = (key: TabKey, label: string) =>
    key === "reviews" && reviewCount ? `${label} (${reviewCount})` : label;

  return (
    <div className={`${poppins.className} relative w-full bg-white text-[#252729]`}>
      {/* ============ Add to Cart Notification Toast ============ */}
      <aside
        aria-live="assertive"
        aria-atomic="true"
        className={`fixed top-4 right-4 z-[999] w-[calc(100vw-32px)] sm:w-[380px] max-w-[390px] transition-all duration-300 ease-out ${showCartToast
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "-translate-y-6 opacity-0 pointer-events-none"
          }`}
      >
        <div className="relative overflow-hidden rounded-2xl border border-[#BDE3B4] bg-white p-4 shadow-[0_12px_36px_rgba(10,50,15,0.18)]">
          {/* Header row */}
          <div className="flex items-center justify-between border-b border-[#EEF5EB] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E5F4DF] text-[#1B7826]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <p className="text-[13.5px] font-semibold text-[#0E491A]">Added to Cart Successfully!</p>
            </div>
            <button
              type="button"
              onClick={() => setShowCartToast(false)}
              className="rounded-full p-1 text-[#888] transition-colors hover:bg-[#F3F4F3] hover:text-[#222]"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Product details */}
          <div className="flex items-center gap-3 pt-3">
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#D7E8D3] bg-[#F7FAF5] p-1">
              <img
                src={galleryImages[0] || "/placeholder-product.png"}
                alt={title}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="truncate text-[13.5px] font-semibold text-[#111]">{title}</h4>
              <p className="text-[11.5px] font-medium text-[#666]">{qtyLabel} • Qty: {qty}</p>
              <p className="text-[13px] font-semibold text-[#145C1A]">{rupees(price * qty)}</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCartToast(false)}
              className="h-[34px] flex-1 rounded-[10px] border border-[#D5DDD2] bg-white text-[12.5px] font-medium text-[#444] transition-colors hover:bg-[#F7F8F6] hover:text-[#111]"
            >
              Continue Shopping
            </button>
            <Link
              href="/checkout"
              onClick={() => setShowCartToast(false)}
              className="flex h-[34px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-gradient-to-r from-[#20790B] to-[#125807] text-[12.5px] font-medium text-white shadow-sm transition-all hover:brightness-105"
            >
              <span>View Cart</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Auto-dismiss progress bar */}
          {showCartToast && (
            <div
              className="absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-[#20790B] to-[#FBC408]"
              style={{
                width: "100%",
                animation: "toastProgress 4.5s linear forwards",
              }}
            />
          )}
        </div>
      </aside>
      <div className="mx-auto max-w-[1440px] px-4 pb-0 pt-2 sm:px-6 lg:px-12">
        {/* ============ Breadcrumb ============ */}
        <nav aria-label="Breadcrumb" className="flex h-[34px] flex-wrap items-center gap-x-2 text-[12px] sm:text-[12.5px] font-medium text-[#666]">
          <Link href="/" aria-label="Home" className="text-[#555] hover:text-[#0B5924]">
            <House className="h-[15px] w-[15px]" strokeWidth={1.8} />
          </Link>
          <Link href="/" className="hover:text-[#0B5924]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#999]" strokeWidth={2} />
          <Link href="/products" className="hover:text-[#0B5924]">Products</Link>
          {category && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#999]" strokeWidth={2} />
              <Link href="/products" className="hover:text-[#0B5924]">{category}</Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 text-[#999]" strokeWidth={2} />
          <span className="font-semibold text-[#14602A]">{title}</span>
        </nav>

        {/* ============ Row 1: gallery · info · sidebar ============ */}
        <div className="mt-[8px] flex flex-col gap-6 min-[1360px]:flex-row min-[1360px]:gap-0">
          <div className="flex flex-col gap-6 lg:flex-row lg:gap-0 min-[1360px]:contents">
            {/* Gallery */}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-[15px] lg:w-[467px] lg:shrink-0">
              <div className="flex shrink-0 items-center gap-2 sm:w-[56px] sm:flex-col sm:gap-0">
                <button
                  type="button"
                  aria-label="Previous picture"
                  onClick={() => scrollThumbs(-1)}
                  className="hidden h-[34px] items-center justify-center text-[#222] hover:text-[#0B5924] sm:flex"
                >
                  <ChevronUp className="h-[22px] w-[22px]" strokeWidth={2} />
                </button>
                <div
                  ref={thumbsRef}
                  className="flex gap-3 overflow-x-auto sm:mt-[6px] sm:max-h-[300px] sm:flex-col sm:overflow-y-auto sm:overflow-x-visible [scrollbar-width:none]"
                >
                  {galleryImages.map((src, idx) => (
                    <button
                      key={src + idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`Show picture ${idx + 1}`}
                      className={`relative h-[56px] w-[56px] shrink-0 overflow-hidden rounded-[10px] bg-[#FBF3E6] transition-all ${activeImageIndex === idx
                        ? "border-2 border-[#163217] p-[3px] shadow-[0_2px_6px_rgba(0,0,0,0.12)]"
                        : "border border-[#ECE8E0] opacity-90 hover:opacity-100"
                        }`}
                    >
                      <span className="relative block h-full w-full overflow-hidden rounded-[7px]">
                        <CmsImage fill sizes="80px" src={src} alt={`${title} – picture ${idx + 1}`} className="object-cover" />
                      </span>
                    </button>
                  ))}
                  {video && (
                    <button
                      type="button"
                      onClick={() => setActiveImageIndex(videoIndex)}
                      aria-label="Play product video"
                      className={`relative h-[56px] w-[56px] shrink-0 overflow-hidden rounded-[10px] bg-[#FBF3E6] transition-all ${showingVideo
                        ? "border-2 border-[#163217] p-[3px] shadow-[0_2px_6px_rgba(0,0,0,0.12)]"
                        : "border border-[#ECE8E0] opacity-90 hover:opacity-100"
                        }`}
                    >
                      <span className="relative block h-full w-full overflow-hidden rounded-[7px] bg-[#1d2a1f]">
                        {ytId ? (
                          <img src={`https://i.ytimg.com/vi/${ytId}/mqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <video src={`${video}#t=0.5`} muted playsInline preload="metadata" className="pointer-events-none h-full w-full object-cover" />
                        )}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                          <span className="flex h-[24px] w-[24px] items-center justify-center rounded-full bg-white/95 shadow-[0_1px_4px_rgba(0,0,0,0.3)]">
                            <Play className="ml-[2px] h-[11px] w-[11px] fill-[#0B5924] text-[#0B5924]" />
                          </span>
                        </span>
                      </span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Next picture"
                  onClick={() => scrollThumbs(1)}
                  className="mt-[10px] hidden h-[34px] items-center justify-center text-[#222] hover:text-[#0B5924] sm:flex"
                >
                  <ChevronDown className="h-[22px] w-[22px]" strokeWidth={2} />
                </button>
              </div>
              <div
                className={`relative aspect-[384/385] w-full self-start overflow-hidden rounded-[16px] sm:w-[384px] sm:shrink-0 ${showingVideo ? "bg-black" : "bg-[#F7DDBA]"
                  }`}
              >
                {showingVideo ? (
                  ytId ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1`}
                      title={`${title} video`}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  ) : (
                    <video
                      key={video}
                      src={video}
                      controls
                      autoPlay
                      playsInline
                      preload="metadata"
                      aria-label={`${title} video`}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  )
                ) : (
                  <ProductPhoto
                    priority
                    sizes="(min-width: 640px) 384px, 100vw"
                    src={galleryImages[activeImageIndex] ?? galleryImages[0]}
                    alt={imageAlt}
                    frameRatio={384 / 385}
                  />
                )}
              </div>
            </div>

            {/* Product info */}
            <div className="min-w-0 flex-1 lg:ml-[20px] flex flex-col justify-between gap-3.5 lg:gap-0 lg:h-[385px]">
              <div>
                {badge && (
                  <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-[#EEF3D4] px-[10px] text-[12px] font-medium text-[#1F3B1F]">
                    <Leaf className="h-[14px] w-[14px] fill-[#4A9A22] text-[#3A8A1A]" strokeWidth={1.5} />
                    <span>{badge}</span>
                  </span>
                )}
                <h1 className="mt-[4px] text-[22px] lg:text-[24px] font-semibold leading-tight tracking-[-0.01em]" style={{ color: GREEN }}>
                  {title}
                </h1>
                {tagline && <p className="mt-[3px] max-w-[420px] text-[13.5px] font-medium leading-[20px] text-[#444]">{tagline}</p>}
              </div>

              {rating > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-medium text-[#555]">
                  <span className="flex gap-[2px]" aria-label={`${rating} out of 5`}>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star
                        key={i}
                        className={`h-[15px] w-[15px] ${i < Math.round(rating) ? "fill-[#FBBC14] text-[#FBBC14]" : "fill-[#E5E5E5] text-[#E5E5E5]"}`}
                      />
                    ))}
                  </span>
                  <span>
                    <span className="font-semibold text-[#111]">{rating}</span>
                    {reviewCount > 0 && ` (${reviewCount.toLocaleString("en-IN")} Reviews)`}
                  </span>
                  {happyCustomers && (
                    <>
                      <span className="h-[16px] w-px bg-[#D0D0D0]" />
                      <Users className="h-[16px] w-[16px] text-[#E59819]" strokeWidth={1.8} />
                      <span>
                        <span className="font-semibold text-[#111]">{happyCustomers}</span> Happy Customers
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Benefit badges (on a narrow phone a label that does not fit its third wraps to a second line) */}
              <div className="grid min-h-[72px] grid-cols-3 rounded-[16px] border border-[#EEEEED] bg-[#F8F8F3] shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:h-[72px]">
                {benefits.badges.map((b, i) => (
                  <div key={b.label} className={`flex min-w-0 flex-col items-center justify-center gap-[3px] px-[4px] sm:px-0 ${i ? "border-l border-[#E2E2DE]" : ""} my-[4px]`}>
                    <BenefitGlyph icon={b.icon} />
                    <span className="text-center text-[12.5px] sm:text-[13px] font-semibold leading-[15px] sm:whitespace-nowrap sm:leading-[17px] text-[#1E2022]">{b.label}</span>
                  </div>
                ))}
              </div>

              {/* Price */}
              <div className="flex min-h-[46px] flex-wrap items-center gap-x-[12px] gap-y-2 rounded-[14px] sm:flex-nowrap border border-[#EFEFE8] bg-[linear-gradient(90deg,#FEF9E8_0%,#FBF9F0_45%,#F8F9F4_100%)] px-[12px] py-[6px] shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                {hasPrice ? (
                  <>
                    {hasDiscount && (
                      <span className="shrink-0 rounded-full bg-[linear-gradient(90deg,#EB9E03,#F4A400)] px-[10px] py-[3px] text-[12.5px] font-semibold leading-none text-white">
                        {percentOff}% OFF
                      </span>
                    )}
                    <span className="shrink-0 text-[19px] lg:text-[21px] font-semibold leading-none" style={{ color: GREEN }}>{rupees(price)}</span>
                    {hasDiscount && (
                      <span className="shrink-0 whitespace-nowrap leading-tight">
                        <span className="block text-[12px] font-medium text-[#777]">
                          M.R.P. <span className="line-through">{rupees(mrp)}</span>
                        </span>
                        <span className="block text-[12.5px] font-semibold text-[#147911]">You Save {rupees(savings)}</span>
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[15px] font-semibold" style={{ color: GREEN }}>Price on request</span>
                )}
                {qtyLabel && (
                  <span className="ml-auto flex shrink-0 items-center gap-[7px] self-stretch border-l border-[#DADAD4] my-[2px] pl-[12px]">
                    <Milk className="h-[18px] w-[18px] text-[#444]" strokeWidth={1.5} />
                    <span className="leading-tight">
                      <span className="block text-[10.5px] font-medium text-[#666]">Net Quantity</span>
                      <span className="block text-[13px] font-semibold text-[#111]">{qtyLabel}</span>
                    </span>
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-[9px]">
                <div className="inline-flex h-[36px] w-[92px] items-center justify-between rounded-[8px] border border-[#D5D5D5] bg-white px-[8px] shadow-sm">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-1 text-[#444] transition-colors hover:text-[#111]">
                    <Minus className="h-[13px] w-[13px]" strokeWidth={2.2} />
                  </button>
                  <span className="text-[13.5px] font-medium text-[#111]" aria-live="polite">{qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(20, q + 1))} className="p-1 text-[#444] transition-colors hover:text-[#111]">
                    <Plus className="h-[13px] w-[13px]" strokeWidth={2.2} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onAdd}
                  disabled={!orderable}
                  className="inline-flex h-[36px] w-[130px] items-center justify-center gap-[7px] rounded-[8px] border border-[#0A4A1F] bg-white text-[13px] font-medium text-[#0A4A1F] shadow-sm transition-all hover:bg-[#F3F8F2] disabled:opacity-50"
                >
                  {justAdded ? <Check className="h-[15px] w-[15px] text-[#0A4A1F]" /> : <ShoppingCart className="h-[15px] w-[15px] text-[#0A4A1F]" strokeWidth={1.9} />}
                  <span>{justAdded ? "Added" : "Add to Cart"}</span>
                </button>
                <button
                  type="button"
                  onClick={onBuy}
                  disabled={!orderable}
                  className="inline-flex h-[36px] min-w-[140px] flex-1 items-center justify-center gap-[7px] rounded-[8px] text-[13.5px] font-medium text-[#0A1F0A] shadow-[0_2px_8px_rgba(235,169,0,0.3)] transition-all hover:brightness-105 disabled:opacity-50"
                  style={{ background: GOLD_BTN }}
                >
                  <Zap className="h-[15px] w-[15px] fill-[#0A3314] text-[#0A3314]" />
                  <span>Buy Now</span>
                </button>
              </div>

              {/* Service features */}
              <ul className="grid grid-cols-2 gap-y-1 sm:flex sm:justify-between">
                {features.map(({ a, b }, i) => {
                  const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
                  return (
                    <li key={`${i}-${a}`} className={`flex items-center gap-[7px] ${i ? "sm:border-l sm:border-[#E2E2E2] sm:pl-[9px]" : ""}`}>
                      <Icon className="h-[20px] w-[20px] shrink-0 text-[#2F6B3A]" strokeWidth={1.6} />
                      <span className="whitespace-nowrap text-[10.5px] font-medium leading-[14px] text-[#444]">
                        <span className="font-semibold text-[#222]">{a}</span>
                        {b && (
                          <>
                            <br />
                            {b}
                          </>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="grid gap-3 md:grid-cols-3 min-[1360px]:ml-[12px] min-[1360px]:flex min-[1360px]:w-[364px] min-[1360px]:shrink-0 min-[1360px]:flex-col min-[1360px]:gap-[6px]">
            {/* Check delivery */}
            <form
              onSubmit={checkPin}
              className="relative overflow-hidden rounded-[14px] px-[16px] pb-[12px] pt-[10px] text-white shadow-[0_4px_12px_rgba(0,46,20,0.25)]"
              style={{ background: "linear-gradient(180deg,#156229 0%,#0D5325 35%,#073E19 70%,#002E14 100%)" }}
            >
              <img
                src="/product-v2/truck.png"
                alt=""
                className="absolute right-[14px] top-[10px] h-[44px] w-[70px] object-contain"
                style={{ maskImage: "radial-gradient(ellipse 50% 50% at 50% 50%, #000 75%, transparent 100%)", WebkitMaskImage: "radial-gradient(ellipse 50% 50% at 50% 50%, #000 75%, transparent 100%)" }}
              />
              <div className="flex items-center gap-[8px]">
                <MapPin className="h-[20px] w-[20px] fill-[#F5B60B] text-[#0B4A1E]" strokeWidth={1.6} />
                <h2 className="text-[15.5px] font-semibold leading-none">{texts.deliveryTitle}</h2>
              </div>
              <p className="mt-[4px] max-w-[240px] text-[11.5px] font-medium leading-[16px] text-white/85">{texts.deliveryDescription}</p>
              <div className="mt-[8px] flex gap-[8px]">
                <label className="flex h-[34px] min-w-0 flex-1 items-center gap-[8px] rounded-[8px] bg-white px-[10px] text-[#555]">
                  <MapPin className="h-[15px] w-[15px] shrink-0 text-[#666]" strokeWidth={1.8} />
                  <input
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                      setPinMsg(null);
                    }}
                    inputMode="numeric"
                    placeholder={texts.deliveryPlaceholder}
                    aria-label="PIN code"
                    className="min-w-0 flex-1 bg-transparent text-[12.5px] font-medium text-[#111] outline-none placeholder:text-[#8A8A8A]"
                  />
                </label>
                <button
                  type="submit"
                  className="h-[34px] w-[74px] shrink-0 rounded-[8px] text-[13px] font-semibold text-[#0A1F0A] hover:brightness-105"
                  style={{ background: GOLD_BTN }}
                >
                  {texts.deliveryButtonLabel}
                </button>
              </div>
              {pinMsg && <p className={`mt-2 text-[11px] font-medium ${pinMsg.ok ? "text-[#D8F5C8]" : "text-[#FFD7A0]"}`}>{pinMsg.text}</p>}
            </form>

            {/* Why choose */}
            <div className="rounded-[14px] border border-[#EEEEEE] bg-white px-[16px] pb-[8px] pt-[10px] shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
              <div className="flex items-center gap-[8px]">
                <img src="/product-v2/leaf.png" alt="" className="h-[30px] w-[32px] object-contain" />
                <h2 className="text-[15.5px] font-semibold leading-none" style={{ color: GREEN }}>{texts.whyChooseTitle}</h2>
              </div>
              <ul className="mt-[6px]">
                {linesOf(texts.whyChooseBullets).map(
                  (t, i, all) => (
                    <li key={`${i}-${t}`} className={`flex min-h-[26px] items-center gap-[8px] ${i < all.length - 1 ? "border-b border-[#F0F0F0]" : ""}`}>
                      <span className="flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#9FD356,#3D9A2B)]">
                        <Check className="h-[10px] w-[10px] text-white" strokeWidth={2.8} />
                      </span>
                      <span className="text-[12px] font-medium text-[#333]">{t}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>

            {/* Guidance */}
            <div className="rounded-[14px] border border-[#F3EBD7] bg-[linear-gradient(180deg,#FEFCF5_0%,#FCF5E5_100%)] px-[16px] pb-[10px] pt-[10px] shadow-[0_2px_10px_rgba(0,0,0,0.05)]">
              <div className="flex items-center gap-[10px]">
                <img src="/product-v2/doctor.png" alt="" className="h-[38px] w-[38px] shrink-0 object-contain" />
                <div>
                  <h2 className="text-[15px] font-semibold leading-tight text-[#092810]">{texts.guidanceTitle}</h2>
                  <p className="mt-[2px] text-[11.5px] font-medium leading-[15px] text-[#444]">{texts.guidanceDescription}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConsultOpen(true)}
                className="mt-[8px] flex h-[34px] w-full items-center justify-center gap-[7px] rounded-full text-[12.5px] font-semibold text-white shadow-[0_3px_8px_rgba(11,89,36,0.3)] transition-all hover:brightness-110"
                style={{ background: GREEN_BTN }}
              >
                <CalendarDays className="h-[15px] w-[15px]" strokeWidth={1.8} />
                <span>{texts.guidanceButtonLabel}</span>
                <ArrowRight className="h-[14px] w-[14px]" strokeWidth={2.2} />
              </button>
            </div>
          </aside>
        </div>

        {/* ============ Row 2: tabs · trust ============ */}
        <div className="mt-[10px] flex flex-col gap-4 min-[1360px]:flex-row min-[1360px]:gap-[16px]">
          <section className="min-w-0 flex-1 overflow-hidden rounded-[16px] border border-[#EAEAEA] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
            <div role="tablist" className="flex items-center overflow-x-auto border-b border-[#ECECEE] px-[8px] py-[5px] [scrollbar-width:none]">
              {TABS.map(({ key, label, icon: Icon }, i) => {
                const active = tab === key;
                return (
                  <React.Fragment key={key}>
                    {i > 0 && !active && tab !== TABS[i - 1].key && <span className="h-[22px] w-px shrink-0 bg-[#E1E0E3]" />}
                    <button
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => setTab(key)}
                      className={`flex h-[32px] shrink-0 items-center justify-center gap-[7px] rounded-[7px] text-[12.5px] sm:text-[13px] transition-colors ${active ? "w-[150px] font-semibold text-white shadow-sm" : "flex-1 px-[12px] font-medium text-[#444] hover:text-[#0B5924]"
                        }`}
                      style={active ? { background: "linear-gradient(180deg,#0B6125,#095D23)" } : undefined}
                    >
                      <Icon className={`h-[15px] w-[15px] ${active ? "fill-[#FFD54A]/30 text-[#FFD54A]" : "text-[#2D8717]"}`} strokeWidth={1.7} />
                      <span className="whitespace-nowrap">{tabLabel(key, label)}</span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Scrolls inside, so everything down to the end of this section fits one screen under the navbar (wide screens:
                the space left there; narrower ones, where the rows stack, a fixed height) */}
            <div className="relative min-h-[0px] max-h-[280px] overflow-y-auto px-[16px] pb-[12px] pt-[10px] [scrollbar-color:#C9D8C4_transparent] [scrollbar-width:thin] min-[1360px]:max-h-[max(56px,calc(100svh-604px))]">
              {tab === "about" && (
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="max-w-[620px]">
                    <h2 className="text-[15.5px] font-semibold leading-tight" style={{ color: GREEN }}>About {title}</h2>
                    <span className="mt-[3px] block h-[2.5px] w-[40px] rounded-full bg-[#EDA515]" />
                    <p className="mt-[6px] whitespace-pre-line text-[12.5px] font-medium leading-[20px] text-[#444]">{about}</p>
                  </div>
                  {aboutImage && (
                    <img src={aboutImage} alt="" className="-my-[4px] mr-[10px] h-[75px] w-auto shrink-0 self-center object-contain mix-blend-multiply" />
                  )}
                </div>
              )}

              {tab === "benefits" && (
                <ul className="grid gap-3 sm:grid-cols-3">
                  {benefits.list.map((b) => (
                    <li key={b.label} className="flex items-center gap-3 rounded-[12px] border border-[#EEEEED] bg-[#F8F8F3] p-3">
                      <BenefitGlyph icon={b.icon} />
                      <span className="text-[12.5px] sm:text-[13px] font-semibold text-[#1E2022]">{b.label}</span>
                    </li>
                  ))}
                </ul>
              )}

              {tab === "ingredients" &&
                (ingredientList.length ? (
                  <ul className="grid gap-2.5 sm:grid-cols-3">
                    {ingredientList.map((ing) => (
                      <li key={ing} className="flex items-center gap-2.5 rounded-[10px] border border-[#EEEEED] bg-[#F8F8F3] p-2.5 text-[12.5px] font-medium text-[#222]">
                        <Leaf className="h-[16px] w-[16px] shrink-0 text-[#2D8717]" strokeWidth={1.7} />
                        {ing}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="whitespace-pre-line text-[12.5px] font-medium leading-[20px] text-[#444]">
                    {productInfo || "Ingredient details will be shared by our clinic team."}
                  </p>
                ))}

              {tab === "howto" && <p className="whitespace-pre-line text-[12.5px] font-medium leading-[20px] text-[#444]">{directions}</p>}

              {tab === "reviews" && (
                <div className="text-[12.5px] font-medium leading-[20px] text-[#444]">
                  {rating > 0 ? (
                    <p>
                      Rated <span className="font-semibold text-[#111]">{rating} out of 5</span>
                      {reviewCount > 0 && ` by ${reviewCount.toLocaleString("en-IN")} customers`}.
                    </p>
                  ) : (
                    <p>{texts.noReviewsText}</p>
                  )}
                  <p className="mt-2 text-[#666]">
                    {texts.reviewsDescription}{" "}
                    <a href={`mailto:${texts.email}`} className="font-semibold text-[#0B5924] underline">{texts.email}</a>.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Trust */}
          <aside className="rounded-[14px] border border-[#EEEFE8] bg-[#FBFCF6] px-[16px] pb-[8px] pt-[10px] shadow-[0_2px_10px_rgba(0,0,0,0.05)] min-[1360px]:w-[342px] min-[1360px]:shrink-0">
            <div className="flex items-center gap-[8px]">
              <ShieldCheck className="h-[22px] w-[22px] shrink-0 text-[#1F5F2A]" strokeWidth={1.7} />
              <h2 className="text-[15.5px] font-semibold leading-tight" style={{ color: GREEN }}>{texts.trustTitle}</h2>
            </div>
            <ul className="mt-[4px]">
              {linesOf(texts.trustBullets).map((t, i) => {
                const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
                return (
                  <li key={`${i}-${t}`} className="flex min-h-[28px] items-center gap-[10px] border-b border-[#ECEDE6]">
                    <Icon className="h-[18px] w-[18px] shrink-0 text-[#2F7D32]" strokeWidth={1.6} />
                    <span className="text-[12.5px] font-medium text-[#222]">{t}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-[6px] flex flex-wrap items-center gap-x-2.5 text-[12px] font-normal text-[#555]">
              <a href={phoneHref} className="hover:text-[#0B5924]">{texts.phone}</a>
              <span className="text-[#888]">|</span>
              <a href={`mailto:${texts.email}`} className="hover:text-[#0B5924]">{texts.email}</a>
            </p>
          </aside>
        </div>

        {/* ============ Row 3: specifications & usage guide ============ */}
        <ProductUsageGuide
          title={title}
          guideImage={product?.guideImage}
          defaultGuideImage={product?.defaultGuideImage}
          category={category}
          productInfo={productInfo}
          directions={directions}
          usageNotes={product?.usageNotes || ""}
          productType={product?.productType || ""}
          packOptions={product?.packOptions || ""}
          description={description}
          howToStep1={product?.howToStep1}
          howToStep2={product?.howToStep2}
          howToStep3={product?.howToStep3}
          keyIngredients={product?.keyIngredients}
          precautionsText={product?.precautions}
          netQuantity={product?.netQuantity}
          formulationType={product?.formulationType}
          manufacturer={product?.manufacturer}
          shelfLife={product?.shelfLife}
          batchExpiry={product?.batchExpiry}
          countryOfOrigin={product?.countryOfOrigin}
        />
      </div>

      {/* ============ Row 4: customer testimonials (full width) ============ */}
      <ProductTestimonials />

      {/* ============ Row 5: explore more products ============ */}
      <div className="pt-[14px] pb-[12px]">
        <ProductExplore currentTitle={title} currentSlug={product?.slug} currentCategory={category} />
      </div>

      <PlanConsultationModal isOpen={consultOpen} onClose={() => setConsultOpen(false)} />
    </div>
  );
}
