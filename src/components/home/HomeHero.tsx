"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { getImageProps } from "next/image";
import { ArrowRight } from "lucide-react";
import { useHome2 } from "@/components/home/Home2Provider";
import { assetUrl } from "@/lib/api";
import { Home2Content, HeroSlide, defaultHeroSlide, fetchHome2 } from "@/lib/content/home";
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

/** Text and buttons are optional: a banner without any shows only its picture */
const hasText = (slide: HeroSlide) =>
  [
    slide.eyebrow,
    slide.titleLine1,
    slide.titleLine2,
    slide.titleHighlight,
    slide.subtitle,
    slide.primaryButtonLabel,
    slide.secondaryButtonLabel,
  ].some((value) => (value || "").trim() !== "");

/**
 * Background picture: a separate image for phones when the admin added one. With text the
 * subject sits on the right (the text is on the left); a picture on its own is centred.
 */
function SlideImage({ slide, first, centred, alt }: { slide: HeroSlide; first: boolean; centred: boolean; alt: string }) {
  const src = assetUrl(slide.image || defaultHeroSlide.image);
  const mobileSrc = assetUrl(slide.mobileImage);
  const loading = first ? "eager" : "lazy";
  const fetchPriority = first ? "high" : "auto";
  const imageClass = `h-full w-full object-cover ${centred ? "object-center" : "object-right"}`;

  if (!mobileSrc) {
    return (
      <CmsImage
        src={src}
        alt={alt}
        fill
        sizes="100vw"
        loading={loading}
        fetchPriority={fetchPriority}
        className={imageClass}
      />
    );
  }

  const common = { alt, fill: true, sizes: "100vw" } as const;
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
      <img {...desktop} alt={alt} className={imageClass} />
    </picture>
  );
}

export default function HomeHero() {
  const { hero: loadedHero } = useHome2();
  // Fetched again when a scheduled banner starts while the page is open (undefined = not yet)
  const [refreshedHero, setRefreshedHero] = useState<Home2Content["hero"] | undefined>(undefined);
  const hero = refreshedHero !== undefined ? refreshedHero : loadedHero;
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Shown slide, the one sliding out and the direction (1 = next from the right, -1 = back)
  const [show, setShow] = useState<{ index: number; prev: number | null; dir: 1 | -1 }>({ index: 0, prev: null, dir: 1 });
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
  const current = show.index % count;
  const outgoing = show.prev === null ? null : show.prev % count;
  const autoplayMs = Math.min(Math.max(Number(hero?.autoplaySeconds) || 5, 3), 30) * 1000;

  // A banner scheduled to start later is not sent ahead of time, only when it starts:
  // fetch the banners again just after that moment
  useEffect(() => {
    const start = time(hero?.nextStartAt);
    if (Number.isNaN(start)) return;
    let active = true;
    const wait = Math.min(Math.max(start - Date.now(), 0) + 1000, MAX_SCHEDULE_WAIT);
    const timer = window.setTimeout(() => {
      fetchHome2().then((content) => {
        if (!active || !content) return;
        setRefreshedHero(content.hero);
        // The backend has just filtered this list by time: show it as it is (an older "now"
        // from an earlier end time would hide the banner that has just started)
        setNow(null);
      });
    }, wait);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [hero]);

  // Re-check the end times of the banners on screen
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

  // The banners change by themselves; only the consultation form, while open, holds them.
  // Any change (also a swipe) starts the wait again.
  useEffect(() => {
    if (count < 2 || isModalOpen) return;
    const timer = window.setTimeout(
      () => setShow((s) => ({ index: ((s.index % count) + 1) % count, prev: s.index % count, dir: 1 })),
      autoplayMs,
    );
    return () => window.clearTimeout(timer);
  }, [current, count, isModalOpen, autoplayMs]);

  if (!hero) return null;

  const goTo = (i: number, dir: 1 | -1) => {
    const next = ((i % count) + count) % count;
    if (next !== current) setShow({ index: next, prev: current, dir });
  };
  const multiple = count > 1;

  return (
    <section
      className="relative w-full overflow-hidden bg-[#FAF7F2]"
      aria-roledescription={multiple ? "carousel" : undefined}
      aria-label={multiple ? "Featured" : undefined}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchStartX.current;
        touchStartX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (!multiple || start === null || end === undefined || Math.abs(end - start) < 50) return;
        // A swipe on phones still moves to the next / previous banner
        if (end < start) goTo(current + 1, 1);
        else goTo(current - 1, -1);
      }}
    >
      {/* Every slide sits in the same grid cell, so the hero is as tall as its tallest slide */}
      <div className="grid">
        {slides.map((slide, i) => {
          const active = i === current;
          const leaving = !active && i === outgoing;
          const animate = !reducedMotion && outgoing !== null;
          const Heading = i === 0 ? "h1" : "h2";
          const consultation = opensConsultation(slide.primaryButtonLink);
          const withText = hasText(slide);
          const hasTitle = Boolean(slide.titleLine1 || slide.titleLine2 || slide.titleHighlight);
          // A picture-only first banner still gives the page its main heading, from the
          // image description (read once: the picture itself is then marked decorative)
          const hiddenHeading = !withText && i === 0 && Boolean(slide.imageAlt?.trim());
          return (
            <div
              key={slide._id ?? i}
              role={multiple ? "group" : undefined}
              aria-roledescription={multiple ? "slide" : undefined}
              aria-label={multiple ? `${i + 1} of ${count}` : undefined}
              aria-hidden={!active}
              inert={!active}
              style={{ "--hero-dir": show.dir } as React.CSSProperties}
              className={`relative col-start-1 row-start-1 ${
                active ? "visible z-[1]" : leaving && animate ? "visible z-0" : "invisible z-0"
              } ${
                animate && active
                  ? "animate-[heroSlideIn_0.9s_cubic-bezier(0.65,0,0.35,1)_both]"
                  : animate && leaving
                    ? "animate-[heroSlideOut_0.9s_cubic-bezier(0.65,0,0.35,1)_both]"
                    : ""
              }`}
            >
              {/* Background image */}
              <div className="absolute inset-0 z-0">
                <SlideImage slide={slide} first={i === 0} centred={!withText} alt={hiddenHeading ? "" : slide.imageAlt} />
                {/* Soft responsive fade on smaller screens to ensure pristine text readability */}
                {withText && (
                  <div className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/90 to-transparent sm:via-[#FAF7F2]/40 md:hidden" />
                )}
              </div>

              {/* Content, aligned with the Navbar (also keeps a picture-only banner the same height) */}
              <div className="relative z-10 mx-auto flex min-h-[440px] sm:min-h-[500px] lg:min-h-[540px] xl:min-h-[580px] max-w-[1400px] flex-col justify-center px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
                {hiddenHeading && <Heading className="sr-only">{slide.imageAlt}</Heading>}
                {withText && (
                  <div className="max-w-xl lg:max-w-2xl">
                    {slide.eyebrow && (
                      <span className="text-[12.5px] sm:text-[13px] lg:text-[13.5px] font-bold tracking-[2px] uppercase text-[#A58351]">
                        {slide.eyebrow}
                      </span>
                    )}

                    {hasTitle && (
                      <Heading className="mt-2.5 font-serif text-[44px] sm:text-[54px] lg:text-[60px] xl:text-[68px] font-medium leading-[1.06] tracking-[-0.02em] text-[#0F382B]">
                        {[slide.titleLine1, slide.titleLine2].filter(Boolean).map((line, n) => (
                          <React.Fragment key={n}>
                            {line}
                            <br />
                          </React.Fragment>
                        ))}
                        {slide.titleHighlight && <span className="italic font-medium">{slide.titleHighlight}</span>}
                      </Heading>
                    )}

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
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Consultation form (primary buttons without a page link) */}
      <PlanConsultationModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
