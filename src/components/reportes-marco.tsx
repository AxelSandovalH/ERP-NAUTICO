import Link from "next/link";
import type { ReactNode } from "react";
import { RANGOS, type Periodo, type RangoId } from "@/lib/reportes/rangos";
import { BotonLink, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

/** Encabezado común de los reportes: título con el periodo y los botones de rango (cada reporte vive en su ruta). */
export async function ReportesMarco({ titulo, base, id, periodo, csv, children }: { titulo: string; base: string; id: RangoId; periodo: Periodo; csv?: boolean; children: ReactNode }) {
  const tr = await getT();
  return (
    <>
      <PageHeader titulo={titulo} sub={tr("{0} · {1} a {2}", { 0: tr(periodo.etiqueta), 1: periodo.desde, 2: periodo.hasta })} acciones={csv ? <BotonLink href={`/reportes/exportar?rango=${id}`} variante="suave">{tr("Descargar CSV")}</BotonLink> : undefined} />
      <nav aria-label={tr("Periodo")} className="mb-6 flex flex-wrap gap-2 text-sm">
        {(Object.keys(RANGOS) as RangoId[]).map((k) => (
          <Link key={k} href={`${base}?rango=${k}`} aria-current={k === id ? "true" : undefined} className={`rounded-full border px-3 py-1 ${k === id ? "border-brand bg-brand-soft font-medium" : "border-line hover:bg-brand-soft/50"}`}>{tr(RANGOS[k])}</Link>
        ))}
      </nav>
      <div className="space-y-6">{children}</div>
    </>
  );
}
