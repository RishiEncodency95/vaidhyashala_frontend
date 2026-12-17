"use client";

import { ArrowDown, ArrowRight } from "lucide-react";
import { defaultUnderstandingSteps, type PanchakarmaStep, usePanchakarma } from "@/lib/content/panchakarma";
import { assetUrl } from "@/lib/api";
import CmsImage from "@/components/common/CmsImage";
import PanchakarmaIcon from "@/components/panchakarma/PanchakarmaIcon";

function StepPhoto({ step, fallback }: { step: PanchakarmaStep; fallback?: PanchakarmaStep }) {
  const image = assetUrl(step.image || fallback?.image);
  if (!image) return null;

  const width = step.imageWidth ?? 640;
  const height = step.imageHeight ?? 320;
  return (
    <div className="relative mt-auto w-full overflow-hidden rounded-xl bg-[#F1EAE0]" style={{ aspectRatio: `${width} / ${height}` }}>
      <CmsImage
        src={image}
        alt={step.imageAlt || (!step.image ? fallback?.imageAlt : "") || ""}
        width={width}
        height={height}
        sizes="(min-width: 1400px) 400px, (min-width: 768px) 33vw, 100vw"
        className="absolute inset-0 object-cover"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}

export default function UnderstandingPanchakarma() {
  const { understanding } = usePanchakarma();
  if (!understanding) return null;
  const steps = understanding.items ?? defaultUnderstandingSteps;

  return (
    <section aria-labelledby="understanding-panchakarma-heading" className="w-full border-b border-[#ECE6DB] bg-[#FAF8F3] pt-2.5 pb-4 sm:pt-3 sm:pb-5">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 id="understanding-panchakarma-heading" className="font-serif text-[32px] sm:text-[38px] lg:text-[42px] font-medium leading-[1.14] text-[#0D3226]">
            {understanding.heading}
          </h2>
          <p className="mt-2 text-[14.5px] sm:text-[15px] font-medium leading-[1.6] text-[#4A5950]">
            {understanding.description}
          </p>
        </div>

        {steps.length > 0 && (
          <ol role="list" className="mt-4 grid gap-7 md:grid-cols-3 md:gap-8">
            {steps.map((step, index) => {
              const fallback = defaultUnderstandingSteps.find(({ title }) => title.toLowerCase() === step.title.trim().toLowerCase());
              const icon = assetUrl(step.iconImage || fallback?.iconImage);
              const hasNext = index < steps.length - 1;

              return (
                <li key={`${index}-${step.title}`} className="relative flex min-w-0 flex-col gap-3 rounded-2xl border border-[#CBB27B] bg-[#FFFDF8] p-3.5 shadow-xs">
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#F5E8CA] text-sm font-semibold tabular-nums text-[#725018]">
                      {step.number || String(index + 1).padStart(2, "0")}
                    </span>
                    <PanchakarmaIcon key={icon} image={icon} width={step.iconWidth ?? 32} height={step.iconHeight ?? 32} className="max-w-[28%]" />
                    <div className="min-w-0 pb-1">
                      <h3 className="font-serif text-[20px] font-semibold leading-tight wrap-anywhere text-[#0D3226] xl:text-[24px]">{step.title}</h3>
                      {step.description && <p className="mt-1 text-[14px] leading-relaxed wrap-anywhere text-[#4A5950]">{step.description}</p>}
                    </div>
                  </div>
                  <StepPhoto step={step} fallback={fallback} />
                  {hasNext && (
                    <ArrowDown aria-hidden="true" className="absolute top-full left-1/2 mt-1 size-5 -translate-x-1/2 text-[#205442] md:hidden" />
                  )}
                  {hasNext && (index + 1) % 3 !== 0 && (
                    <ArrowRight aria-hidden="true" className="absolute top-1/2 left-full ml-1.5 hidden size-5 -translate-y-1/2 text-[#205442] md:block" />
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
