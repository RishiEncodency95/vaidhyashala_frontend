"use client";

import ConcernCards from "@/components/common/ConcernCards";
import { useTreatments } from "@/components/treatments/TreatmentsProvider";

export default function HealthConcerns() {
  const { healthConcerns } = useTreatments();
  if (!healthConcerns) return null;

  return (
    <section aria-labelledby="treatments-concerns-heading" className="w-full bg-white pt-2.5 sm:pt-3 pb-2.5 sm:pb-3 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <span className="text-[11.5px] sm:text-[12px] font-semibold tracking-[1.5px] uppercase text-[#A58351]">
            {healthConcerns.eyebrow}
          </span>
          <h2 id="treatments-concerns-heading" className="mt-1.5 font-serif text-[32px] sm:text-[38px] lg:text-[42px] font-medium leading-[1.14] text-[#0D3226]">
            {healthConcerns.heading}
          </h2>
          <p className="mt-2 text-[14.5px] sm:text-[15px] font-medium leading-[1.6] text-[#4A5950]">
            {healthConcerns.description}
          </p>
        </div>

        <ConcernCards items={healthConcerns.items} />
      </div>
    </section>
  );
}
