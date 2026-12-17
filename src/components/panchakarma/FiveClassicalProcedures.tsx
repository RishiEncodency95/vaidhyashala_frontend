"use client";

import { defaultClassicalProcedures, usePanchakarma } from "@/lib/content/panchakarma";
import { assetUrl } from "@/lib/api";
import PanchakarmaIcon from "@/components/panchakarma/PanchakarmaIcon";

export default function FiveClassicalProcedures() {
  const { classicalProcedures } = usePanchakarma();
  if (!classicalProcedures) return null;
  const procedures = classicalProcedures.items ?? defaultClassicalProcedures;

  return (
    <section aria-labelledby="classical-procedures-heading" className="w-full border-b border-[#D8E3DA] bg-[#EDF2E6] py-6 sm:py-9">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center gap-5">
          <span aria-hidden="true" className="hidden h-px flex-1 bg-[#CBB27B] md:block" />
          <h2 id="classical-procedures-heading" className="text-center font-serif text-[28px] leading-tight font-medium text-[#0D3226] sm:text-[36px] lg:text-[42px]">
            {classicalProcedures.heading}
          </h2>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-[#CBB27B] md:block" />
        </div>

        {procedures.length > 0 && (
          <ul role="list" className="mt-5 grid gap-3.5 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {procedures.map((procedure, index) => {
              const fallback = defaultClassicalProcedures.find(({ title }) => title.toLowerCase() === procedure.title.trim().toLowerCase());
              const icon = assetUrl(procedure.iconImage || fallback?.iconImage);

              return (
                <li key={`${index}-${procedure.title}`} className="flex min-w-0 flex-col items-center rounded-xl border border-[#E0E7D7] bg-[#FCFAF2] px-3.5 py-5 text-center sm:px-4 sm:py-6">
                  <PanchakarmaIcon key={icon} image={icon} width={procedure.iconWidth ?? 64} height={procedure.iconHeight ?? 64} />
                  <h3 className="mt-3.5 max-w-full font-serif text-[19px] leading-tight font-semibold wrap-anywhere text-[#174A36] xl:text-[23px]">{procedure.title}</h3>
                  {procedure.description && <p className="mt-2 max-w-xs text-[14px] leading-relaxed wrap-anywhere text-[#4A5950]">{procedure.description}</p>}
                </li>
              );
            })}
          </ul>
        )}

        {classicalProcedures.note && <p className="mx-auto mt-4 max-w-5xl text-center text-[13.5px] leading-relaxed text-[#4A5950] sm:text-[14px]">{classicalProcedures.note}</p>}
      </div>
    </section>
  );
}
