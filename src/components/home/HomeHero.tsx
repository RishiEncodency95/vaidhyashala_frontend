"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { getImageProps } from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useHome2 } from "@/components/home/Home2Provider";
import { assetUrl } from "@/lib/api";
import { HeroSlide, defaultHeroSlide } from "@/lib/content/home";
import CmsImage, { canOptimize } from "@/components/common/CmsImage";
import PlanConsultationModal from "@/components/consultation/PlanConsultationModal";

/** An empty primary link, or one pointing at "#consultation", opens the consultation form */
const opensConsultation = (link: string) => {
  const value = (link || "").trim();
  return !value || /^(\/|\/home)?#consultation$/i.test(value);
};

const time = (value?: string | null) => (value ? new Date(value).getTime() : NaN);

const isLive = (slide: HeroSlide, now: number) => {
  const start = time(slide.startAt);
  const end = time(slide.endAt);
  return (Number.isNaN(start) || start <= now) && (Number.isNaN(end) || end > now);
};

/** Longest wait between schedule checks (setTimeout cannot wait more than ~24 days) */
const MAX_SCHEDULE_WAIT = 6 * 60 * 60 * 1000;

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (onChange: () => void) => {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(reducedMotionQuery).matches, () => false);

const IMAGE_CLASS = "h-full w-full object-cover object-right";

/** Background picture: a separate image for phones when the admin added one */
function SlideImage({ slide, first }: { slide: HeroSlide; first: boolean }) {
  const src = assetUrl(slide.image || defaultHeroSlide.image);
  const mobileSrc = assetUrl(slide.mobileImage);
  const loading = first ? "eager" : "lazy";
  const fetchPriority = first ? "high" : "auto";

  if (!mobileSrc) {
    return (
      <CmsImage
        src={src}
        alt={slide.imageAlt}
        fill
        sizes="100vw"
        loading={loading}
        fetchPriority={fetchPriority}
        className={IMAGE_CLASS}
      />
    );
  }

  const common = { alt: slide.imageAlt, fill: true, sizes: "100vw" } as const;
  const { props: mobile } = getImageProps({ ...common, src: mobileSrc, unoptimized: !canOptimize(mobileSrc) });
  const { props: desktop } = getImageProps({
    ...common,
    src,
    unoptimized: !canOptimize(src),
    loading,
    fetchPriority,
  });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={mobile.srcSet || mobile.src} sizes={mobile.sizes} />
      {/* next/image cannot switch pictures by screen size, so its props go on a plain <picture> */}
      <img {...desktop} alt={slide.imageAlt} className={IMAGE_CLASS} />
    </picture>
  );
}

export default function HomeHero() {
  const { hero } = useHome2();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  // null until a banner's start or end time passes while the page is open: until then the
  // backend's list (already filtered when it was loaded) is used as it is
  const [now, setNow] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const reducedMotion = useReducedMotion();

  const allSlides = useMemo(() => hero?.slides ?? [], [hero]);
  const live = now === null ? allSlides : allSlides.filter((s) => isLive(s, now));
  // Hero switched on but nothing live right now: show the website's own banner
  const slides = live.length ? live : [defaultHeroSlide];
  const count = slides.length;
  const current = index % count;
  const autoplayMs = Math.min(Math.max(Number(hero?.autoplaySeconds) || 6, 3), 30) * 1000;
  const paused = hovered || focused || stopped || isModalOpen || reducedMotion;

  // Re-check the schedule when the next banner starts or ends
  useEffect(() => {
    const t = Date.now();
    const upcoming = allSlides
      .flatMap((s) => [time(s.startAt), time(s.endAt)])
      .filter((v) => !Number.isNaN(v) && v > t);
    if (!upcoming.length) return;
    const wait = Math.min(Math.min(...upcoming) - t + 500, MAX_SCHEDULE_WAIT);
    const timer = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(timer);
  }, [allSlides, now]);

  // Autoplay; any change of slide (also by hand) starts the wait again
  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), autoplayMs);
    return () => window.clearTimeout(timer);
  }, [current, count, paused, autoplayMs]);

  if (!hero) return null;

  const goTo = (i: number) => setIndex(((i % count) + count) % count);
  const multiple = count > 1;

  return (
    <section
      className="relative w-full overflow-hidden bg-[#FAF7F2]"
      aria-roledescription={multiple ? "carousel" : undefined}
      aria-label={multiple ? "Featured" : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      // Keyboard focus pauses the slides; a mouse click or tap on a control does not
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches?.(":focus-visible")) setFocused(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        touchStartX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (!multiple || start === null || end === undefined || Math.abs(end - start) < 50) return;
        goTo(end < start ? current + 1 : current - 1);
      }}
    >
      {/* Every slide sits in the same grid cell, so the hero is as tall as its tallest slide */}
      <div className="grid">
        {slides.map((slide, i) => {
          const active = i === current;
          const Heading = i === 0 ? "h1" : "h2";
          const consultation = opensConsultation(slide.primaryButtonLink);
          return (
            <div
              key={slide._id ?? i}
              role={multiple ? "group" : undefined}
              aria-roledescription={multiple ? "slide" : undefined}
              aria-label={multiple ? `${i + 1} of ${count}` : undefined}
              aria-hidden={!active}
              inert={!active}
              className={`relative col-start-1 row-start-1 ${active ? "z-[1] opacity-100" : "z-0 opacity-0"} ${
                reducedMotion ? "" : "transition-opacity duration-700 ease-in-out"
              }`}
            >
              {/* Background image */}
              <div className="absolute inset-0 z-0">
                <SlideImage slide={slide} first={i === 0} />
                {/* Soft responsive fade on smaller screens to ensure pristine text readability */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/90 to-transparent sm:via-[#FAF7F2]/40 md:hidden" />
              </div>

              {/* Content, aligned with the Navbar */}
              <div
                className={`relative z-10 mx-auto flex min-h-[440px] sm:min-h-[500px] lg:min-h-[540px] xl:min-h-[580px] max-w-[1400px] flex-col justify-center px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 ${
                  multiple ? "pb-20 sm:pb-20 lg:pb-20" : ""
                }`}
              >
                <div className="max-w-xl lg:max-w-2xl">
                  {slide.eyebrow && (
                    <span className="text-[12.5px] sm:text-[13px] lg:text-[13.5px] font-bold tracking-[2px] uppercase text-[#A58351]">
                      {slide.eyebrow}
                    </span>
                  )}

                  <Heading className="mt-2.5 font-serif text-[44px] sm:text-[54px] lg:text-[60px] xl:text-[68px] font-medium leading-[1.06] tracking-[-0.02em] text-[#0F382B]">
                    {[slide.titleLine1, slide.titleLine2].filter(Boolean).map((line, n) => (
                      <React.Fragment key={n}>
                        {line}
                        <br />
                      </React.Fragment>
                    ))}
                    {slide.titleHighlight && <span className="italic font-medium">{slide.titleHighlight}</span>}
                  </Heading>

                  {slide.subtitle && (
                    <p className="mt-3.5 sm:mt-4 text-[16px] sm:text-[17px] lg:text-[18px] font-medium leading-[1.6] text-[#4A5950] max-w-[520px]">
                      {slide.subtitle}
                    </p>
                  )}

                  {(slide.primaryButtonLabel || slide.secondaryButtonLabel) && (
                    <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-4">
                      {slide.primaryButtonLabel &&
                        (consultation ? (
                          <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            className="group inline-flex items-center gap-3 rounded-md bg-[#0A3527] px-7 sm:px-8 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-semibold text-white shadow-xs transition-all hover:bg-[#124534] cursor-pointer"
                          >
                            <span>{slide.primaryButtonLabel}</span>
                            <ArrowRight className="h-4.5 w-4.5 sm:h-5 sm:w-5 transition-transform duration-200 group-hover:translate-x-1" />
                          </button>
                        ) : (
                          <Link
                            href={slide.primaryButtonLink}
                            className="group inline-flex items-center gap-3 rounded-md bg-[#0A3527] px-7 sm:px-8 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-semibold text-white shadow-xs transition-all hover:bg-[#124534]"
                          >
                            <span>{slide.primaryButtonLabel}</span>
                            <ArrowRight className="h-4.5 w-4.5 sm:h-5 sm:w-5 transition-transform duration-200 group-hover:translate-x-1" />
                          </Link>
                        ))}

                      {slide.secondaryButtonLabel && (
                        <Link
                          href={slide.secondaryButtonLink || "/treatments"}
                          className="inline-flex items-center rounded-md border border-[#D0C9BD] bg-[#FAF7F2]/80 backdrop-blur-xs px-7 sm:px-8 py-3.5 sm:py-4 text-[15px] sm:text-[16px] font-semibold text-[#0E382B] transition-all hover:border-[#0E382B] hover:bg-[#F2ECE1]"
                        >
                          <span>{slide.secondaryButtonLabel}</span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide controls: only when more than one banner is live */}
      {multiple && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-7 z-20">
          <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#D0C9BD] bg-[#FAF7F2]/85 px-2 py-1.5 backdrop-blur-xs">
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                aria-label="Previous banner"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#0E382B] transition-colors hover:bg-[#F2ECE1] cursor-pointer"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <div className="flex items-center gap-1.5">
                {slides.map((slide, i) => (
                  <button
                    key={slide._id ?? i}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Show banner ${i + 1} of ${count}`}
                    aria-current={i === current ? "true" : undefined}
                    className="flex h-8 items-center justify-center px-0.5 cursor-pointer"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-300 ${
                        i === current ? "w-6 bg-[#0A3527]" : "w-2 bg-[#0A3527]/30 hover:bg-[#0A3527]/50"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                aria-label="Next banner"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#0E382B] transition-colors hover:bg-[#F2ECE1] cursor-pointer"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setStopped((s) => !s)}
                  aria-label={stopped ? "Play banners" : "Pause banners"}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#0E382B] transition-colors hover:bg-[#F2ECE1] cursor-pointer"
                >
                  {stopped ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Consultation form (primary buttons without a page link) */}
      <PlanConsultationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
