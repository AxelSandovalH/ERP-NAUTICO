import Link from "next/link";
import type { EstadoReserva, Prisma } from "@prisma/client";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { aDate, dinero, esIso, hoyIso } from "@/lib/fechas";
import { minutosAHora } from "@/lib/reservas/disponibilidad";
import { ESTADOS_RESERVA, TONO_RESERVA } from "@/lib/etiquetas";
import { BotonLink, Insignia, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Reservas")} · FleetNautic` };
}

export default async function ReservasPage({ searchParams }: { searchParams: Promise<{ estado?: string; desde?: string; q?: string }> }) {
  const tr = await getT();
  const sp = await searchParams;
  const s = await requireModulo("reservas");
  const desde = esIso(sp.desde) ? sp.desde : hoyIso(s.zonaHoraria);
  const estado = sp.estado && sp.estado in ESTADOS_RESERVA ? (sp.estado as EstadoReserva) : undefined;
  const q = sp.q?.trim();
  const where: Prisma.ReservaWhereInput = {
    fecha: { gte: aDate(desde) },
    ...(estado ? { estado } : {}),
    ...(q ? { OR: [{ cliente: { nombre: { contains: q, mode: "insensitive" } } }, ...(Number(q) ? [{ folio: Number(q) }] : [])] } : {}),
  };
  const reservas = await withTenant(s.tenantId, (tx) =>
    tx.reserva.findMany({ where, orderBy: [{ fecha: "asc" }, { inicioMin: "asc" }], take: 200, include: { cliente: true, embarcacion: true, pagos: true } }));
  return (
    <>
      <PageHeader titulo={tr("Reservas")} sub={tr("Desde {0}", { 0: desde })}
        acciones={puede(s.rol, "reservas:escribir") && <BotonLink href="/reservas/nueva">{tr("Nueva reserva")}</BotonLink>} />
      <form className="mb-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">{tr("Desde")}<input name="desde" type="date" defaultValue={desde} className="mt-1 block rounded-lg border border-line bg-surface px-3 py-2" /></label>
        <label className="text-sm">{tr("Estado")}<select name="estado" defaultValue={estado ?? ""} className="mt-1 block rounded-lg border border-line bg-surface px-3 py-2">
            <option value="">{tr("Todos")}</option>
            {Object.entries(ESTADOS_RESERVA).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}
          </select>
        </label>
        <label className="text-sm">{tr("Cliente o folio")}<input name="q" defaultValue={q} className="mt-1 block rounded-lg border border-line bg-surface px-3 py-2" /></label>
        <button className="rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:bg-brand-soft">{tr("Filtrar")}</button>
      </form>
      {reservas.length === 0 ? <Vacio>{tr("No hay reservas con estos filtros.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Folio")}</Th><Th>{tr("Fecha")}</Th><Th>{tr("Horario")}</Th><Th>{tr("Embarcación")}</Th><Th>{tr("Cliente")}</Th><Th>{tr("Estado")}</Th><Th>{tr("Saldo")}</Th></tr></thead>
          <tbody>
            {reservas.map((r) => {
              const saldo = r.totalCentavos - r.pagos.reduce((a, p) => a + p.montoCentavos, 0);
              return (
                <tr key={r.id} className="hover:bg-brand-soft/50">
                  <Td><Link href={`/reservas/${r.id}`} className="font-medium text-brand">#{r.folio}</Link></Td>
                  <Td>{r.fecha.toISOString().slice(0, 10)}</Td>
                  <Td>{minutosAHora(r.inicioMin)}–{minutosAHora(r.finMin)}</Td>
                  <Td><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.embarcacion.color }} />{r.embarcacion.nombre}</Td>
                  <Td>{r.cliente.nombre}</Td>
                  <Td><Insignia tono={TONO_RESERVA[r.estado]}>{tr(ESTADOS_RESERVA[r.estado])}</Insignia></Td>
                  <Td>{r.estado === "CANCELADA" ? "—" : saldo === 0 ? <Insignia tono="verde">{tr("Pagada")}</Insignia> : dinero(saldo, s.moneda)}</Td>
                </tr>
              );
            })}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
