"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTermsPage } from "@/lib/content/terms";
import { assetUrl } from "@/lib/api";
import CmsImage from "@/components/common/CmsImage";

export default function BeforeSubmittingBanner() {
  const { beforeSubmitting, relatedLinks } = useTermsPage();
  if (!beforeSubmitting && !relatedLinks) return null;

  return (
    <section className="w-full bg-[#FAF8F3] pb-12 sm:pb-16">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Main Banner Image */}
        {beforeSubmitting && beforeSubmitting.image && (
          <div className="w-full">
            <CmsImage
              width={1965}
              height={330}
              sizes="(min-width: 1400px) 1360px, 100vw"
              src={assetUrl(beforeSubmitting.image)}
              alt={beforeSubmitting.imageAlt}
              className="w-full h-auto object-contain"
            />
          </div>
        )}

        {/* RELATED LINKS Row */}
        {relatedLinks && relatedLinks.items.length > 0 && (
          <div className="mt-8 flex items-center justify-between border-t border-[#E8E2D4] pt-5">
            <span className="text-[11.5px] font-semibold tracking-[1.5px] uppercase text-[#A58351]">
              {relatedLinks.label}
            </span>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {relatedLinks.items.map((link, index) => (
                <Link
                  key={index}
                  href={link.link}
                  className="group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#123E30] transition-colors hover:text-[#0D3226]"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
