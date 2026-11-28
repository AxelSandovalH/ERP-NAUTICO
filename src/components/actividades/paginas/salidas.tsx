import Link from "next/link";
import { requireModulo } from "@/lib/auth/session";
import { CONFIG, permiso, type ModuloActividad } from "@/lib/actividades/modulos";
import { withTenant } from "@/lib/db/tenant";
import { aIso, fechaLarga, hoyIso } from "@/lib/fechas";
import { puede } from "@/modules/permisos";
import { minutosAHora } from "@/lib/reservas/disponibilidad";
import { salidasAgenda } from "@/lib/actividades/servicio";
import { BotonLink, Insignia, PageHeader, Select, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Tile } from "@/components/graficas/tile";
import { getT } from "@/lib/i18n/server";

const DIAS = 30;
type Fila = Awaited<ReturnType<typeof salidasAgenda>>[number];

async function Cupo({ ocupados, cupo }: { ocupados: number; cupo: number }) {
  const tr = await getT();
  const lleno = ocupados >= cupo;
  return (
    <div className="min-w-28">
      <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${lleno ? "bg-amber-500" : "bg-brand"}`} style={{ width: `${Math.min(100, (ocupados / Math.max(1, cupo)) * 100)}%` }} /></div>
      <p className="mt-1 text-xs text-muted">{ocupados}{tr(" de ")}{cupo}{lleno ? tr(" · llena") : ""}</p>
    </div>
  );
}

async function TablaSalidas({ filas, base }: { filas: Fila[]; base: string }) {
  const tr = await getT();
  return (
    <Tabla>
      <thead><tr><Th>{tr("Hora")}</Th><Th>{tr("Actividad")}</Th><Th>{tr("Embarcación · Guía")}</Th><Th>{tr("Lugares")}</Th><Th>{tr("Estado")}</Th></tr></thead>
      <tbody>
        {filas.map((x) => (
          <tr key={x.id} className="hover:bg-brand-soft/50">
            <Td className="whitespace-nowrap font-medium"><Link href={`${base}/salidas/${x.id}`} className="text-brand">{minutosAHora(x.inicioMin)}</Link><span className="block text-xs font-normal text-muted">{tr("a ")}{minutosAHora(x.finMin)}</span></Td>
            <Td><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: x.actividad.color }} />{x.actividad.nombre}</Td>
            <Td className="text-xs">{x.embarcacion?.nombre ?? <span className="text-muted">{tr("Sin embarcación")}</span>}{x.zonaPesca && <span className="block text-muted">{tr("Zona: ")}{x.zonaPesca.nombre}</span>}<span className="block text-muted">{x.guia ? `${x.guia.nombre} ${x.guia.apellido}`.trim() : tr("Sin guía")}</span></Td>
            <Td><Cupo ocupados={x.ocupados} cupo={x.cupo} /></Td>
            <Td>{x.estado === "COMPLETADA" ? <Insignia tono="verde">{tr("Completada")}</Insignia> : <Insignia tono="azul">{tr("Programada")}</Insignia>}</Td>
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

/** Agenda de salidas: lo de hoy primero y, debajo, los próximos días. */
export async function Salidas({ m, actividad }: { m: ModuloActividad; actividad?: string }) {
  const tr = await getT();
  const cfg = CONFIG[m];
  const q = { actividad };
  const s = await requireModulo(m, permiso(m, "ver"));
  const hoy = hoyIso(s.zonaHoraria);
  const d = await withTenant(s.tenantId, async (tx) => ({
    salidas: await salidasAgenda(tx, hoy, DIAS, { actividadId: q.actividad || undefined, tipo: cfg.tipo }),
    actividades: await tx.actividad.findMany({ where: { tipo: cfg.tipo }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  }));
  const deHoy = d.salidas.filter((x) => aIso(x.fecha) === hoy);
  const proximos = new Map<string, Fila[]>();
  for (const x of d.salidas) { const f = aIso(x.fecha); if (f !== hoy) proximos.set(f, [...(proximos.get(f) ?? []), x]); }
  const ocupadosHoy = deHoy.reduce((a, x) => a + x.ocupados, 0), cupoHoy = deHoy.reduce((a, x) => a + x.cupo, 0);
  const llenas = d.salidas.filter((x) => x.libres === 0).length;
  const editar = puede(s.rol, permiso(m, "escribir"));
  return (
    <>
      <PageHeader titulo={tr(cfg.salidaPlural)} sub={tr("Hoy, {0}", { 0: fechaLarga(hoy, tr.idioma) })} acciones={editar && <BotonLink href={`${cfg.base}/salidas/nueva`}>{tr("Programar salida")}</BotonLink>} />
      <form className="mb-4 flex flex-wrap items-end gap-2 text-sm" action={`${cfg.base}/salidas`}>
        <label className="text-muted">{tr("Actividad")}<Select name="actividad" defaultValue={q.actividad ?? ""} className="ml-2 inline-block w-auto"><option value="">{tr("Todas")}</option>{d.actividades.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</Select>
        </label>
        <button className="rounded-lg border border-line px-3 py-2 hover:bg-brand-soft">{tr("Filtrar")}</button>
      </form>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Tile etiqueta={tr("Salidas hoy")} valor={String(deHoy.length)} />
        <Tile etiqueta={tr("Lugares apartados hoy")} valor={tr("{0} de {1}", { 0: ocupadosHoy, 1: cupoHoy })} />
        <Tile etiqueta={tr("Salidas llenas ({0} días)", { 0: DIAS })} valor={String(llenas)} nota={llenas ? tr("Sin lugares libres") : undefined} />
      </div>
      <h2 className="mb-3 text-lg font-semibold">{tr("Hoy")}</h2>
      {deHoy.length === 0 ? <Vacio>{tr("No hay salidas hoy.")}{editar && tr(" Programa una desde «Programar salida».")}</Vacio> : <TablaSalidas filas={deHoy} base={cfg.base} />}
      <h2 className="mb-3 mt-8 text-lg font-semibold">{tr("Próximos días")}</h2>
      {proximos.size === 0 ? <Vacio>{tr("No hay salidas programadas en los próximos ")}{DIAS}{tr(" días.")}</Vacio> : (
        <div className="space-y-6">
          {[...proximos].map(([f, lista]) => (
            <section key={f}>
              <h3 className="mb-2 text-sm font-semibold text-muted first-letter:uppercase">{fechaLarga(f, tr.idioma)} · {lista.length} {tr(lista.length === 1 ? "salida" : "salidas")}</h3>
              <TablaSalidas filas={lista} base={cfg.base} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
