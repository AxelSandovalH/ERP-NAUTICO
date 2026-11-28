"use client";
import { useT } from "@/lib/i18n/client";
import { useId, useState } from "react";
import { Plus } from "lucide-react";

/** Acordeón de preguntas: la respuesta se despliega con animación (la altura pasa de 0fr a 1fr, sin medir con JavaScript). */
export function Preguntas({ preguntas }: { preguntas: { p: string; r: string }[] }) {
  const tr = useT();
  const [abiertas, setAbiertas] = useState<ReadonlySet<number>>(new Set());
  const id = useId();
  function alternar(i: number) {
    setAbiertas((antes) => {
      const despues = new Set(antes);
      if (!despues.delete(i)) despues.add(i);
      return despues;
    });
  }
  return (
    <div className="mt-12 divide-y divide-line border-y border-line">
      {preguntas.map(({ p, r }, i) => {
        const abierta = abiertas.has(i);
        return (
          <div key={p}>
            <h3>
              <button type="button" id={`${id}-p${i}`} aria-expanded={abierta} aria-controls={`${id}-r${i}`} onClick={() => alternar(i)} className="flex w-full cursor-pointer items-center justify-between gap-6 py-6 text-left text-base font-medium md:text-lg">
                {tr(p)}
                <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-300 motion-reduce:transition-none ${abierta ? "rotate-45 bg-brand text-brand-fg" : "bg-brand-soft text-brand"}`}><Plus className="h-4 w-4" /></span>
              </button>
            </h3>
            <div id={`${id}-r${i}`} role="region" aria-labelledby={`${id}-p${i}`} inert={!abierta} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${abierta ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-7 pr-12 leading-relaxed text-muted">{tr(r)}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
