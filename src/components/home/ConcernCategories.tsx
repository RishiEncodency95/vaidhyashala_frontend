"use client";

import ConcernCards from "@/components/common/ConcernCards";
import { useHome2 } from "@/components/home/Home2Provider";

export default function ConcernCategories() {
  const { concerns } = useHome2();
  if (!concerns) return null;

  return (
    <section aria-labelledby="home-concerns-heading" className="w-full bg-white pt-2.5 sm:pt-3 pb-2.5 sm:pb-3 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-4xl lg:max-w-5xl">
          <span className="text-[11.5px] sm:text-[12px] font-semibold tracking-[1.5px] uppercase text-[#A58351]">
            {concerns.eyebrow}
          </span>
          <h2 id="home-concerns-heading" className="mt-1.5 font-serif text-[30px] sm:text-[34px] md:text-[38px] lg:text-[40px] xl:text-[42px] font-medium leading-[1.14] text-[#0D3226]">
            {concerns.heading}
          </h2>
          <p className="mt-2 text-[14.5px] sm:text-[15px] font-medium leading-[1.6] text-[#4A5950] max-w-4xl">
            {concerns.description}
          </p>
        </div>

        <ConcernCards items={concerns.items} />
      </div>
    </section>
  );
}
