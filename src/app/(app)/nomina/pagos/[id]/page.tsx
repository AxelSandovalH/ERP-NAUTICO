import { localeDe } from "@/lib/i18n/traducir";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { aIso, dinero, hoyIso } from "@/lib/fechas";
import { clasificarDias, type EstadoDia } from "@/lib/nomina/calculo";
import { diasEntre } from "@/lib/nomina/periodos";
import { ESQUEMAS_PAGO, ESTADOS_DIA, ESTADOS_PAGO_NOMINA, METODOS_PAGO } from "@/lib/etiquetas";
import { Campo, Card, Input, Insignia, PageHeader, Select, Tabla, Td, Th } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { agregarConceptoAccion, cancelarPagoAccion, marcarPagadoAccion, quitarConceptoAccion, recalcularPagoAccion } from "../../actions";
import { getT } from "@/lib/i18n/server";

const fechaCorta = (locale: string) => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default async function PagoPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getT();
  const { id } = await params;
  const s = await requireModulo("nomina", "nomina:administrar");
  const conGastos = s.modulos.includes("gastos");
  const { p, entradas, manuales, cuentas } = await withTenant(s.tenantId, async (tx) => {
    const cuentas = conGastos ? await tx.cuenta.findMany({ where: { activa: true }, orderBy: { nombre: "asc" } }) : [];
    const p = await tx.pagoNomina.findUnique({ where: { id }, include: { empleado: true, conceptos: { orderBy: [{ tipo: "asc" }, { automatico: "desc" }] } } });
    if (!p) return { p: null, entradas: [], manuales: [], cuentas };
    const rango = { gte: p.periodoInicio, lte: p.periodoFin };
    return {
      p, cuentas,
      entradas: await tx.checada.findMany({ where: { empleadoId: p.empleadoId, tipo: "ENTRADA", dia: rango }, select: { dia: true } }),
      manuales: await tx.diaAsistencia.findMany({ where: { empleadoId: p.empleadoId, fecha: rango } }),
    };
  });
  if (!p) notFound();
  const pendiente = p.estado === "PENDIENTE";
  const hoy = hoyIso(s.zonaHoraria);
  const dias = clasificarDias(
    diasEntre(aIso(p.periodoInicio), aIso(p.periodoFin)), new Set(entradas.map((c) => aIso(c.dia))),
    new Map<string, EstadoDia>(manuales.map((m) => [aIso(m.fecha), m.estado])));

  return (
    <>
      <Link href={`/nomina?fecha=${aIso(p.periodoInicio)}&p=${p.empleado.periodicidad}`} className="mb-3 inline-block text-sm text-muted hover:text-foreground">{tr("← Nómina")}</Link>
      <PageHeader titulo={`${p.empleado.nombre} ${p.empleado.apellido}`} sub={`${aIso(p.periodoInicio)} → ${aIso(p.periodoFin)} · ${tr(ESQUEMAS_PAGO[p.esquema])}`}
        acciones={<Insignia tono={p.estado === "PAGADO" ? "verde" : p.estado === "CANCELADO" ? "rojo" : "ambar"}>{tr(ESTADOS_PAGO_NOMINA[p.estado])}</Insignia>} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">{tr("Cálculo")}</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
              <dt className="text-muted">{p.esquema === "POR_DIA" ? tr("{0} días × {1}", { 0: p.diasTrabajados, 1: dinero(p.sueldoCentavos, s.moneda) }) : tr("Sueldo del periodo")}</dt><dd>{dinero(p.brutoCentavos, s.moneda)}</dd>
              {p.conceptos.map((c) => (
                <div key={c.id} className="contents">
                  <dt className="flex items-center gap-2 text-muted">
                    {c.concepto}{c.automatico && <Insignia>{tr("auto")}</Insignia>}
                    {pendiente && !c.automatico && <BotonAccion etiqueta={tr("Quitar")} variante="peligro" accion={quitarConceptoAccion.bind(null, c.id)} />}
                  </dt>
                  <dd className={c.tipo === "BONO" ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>{c.tipo === "BONO" ? "+" : "−"}{dinero(c.montoCentavos, s.moneda)}</dd>
                </div>
              ))}
              <dt className="border-t border-line pt-2 font-semibold">{tr("Neto a pagar")}</dt><dd className="border-t border-line pt-2 text-lg font-semibold">{dinero(p.netoCentavos, s.moneda)}</dd>
            </dl>
            {p.estado === "PAGADO" && <p className="mt-3 text-xs text-muted">{tr("Pagado ")}{p.pagadoEn?.toISOString().slice(0, 10)} · {p.metodo ? tr(METODOS_PAGO[p.metodo]) : ""}{p.referencia ? ` · ${p.referencia}` : ""}</p>}
            {p.diasSinRegistro > 0 && p.estado !== "CANCELADO" && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                {p.diasSinRegistro} {p.diasSinRegistro === 1 ? tr("día") : tr("días")}{tr(" sin checada ni corrección.")}{p.esquema === "POR_DIA" ? tr(" No se pagan.") : tr(" No descuentan.")}{tr(" Corrígelos en Asistencia si trabajó.")}</p>
            )}
          </Card>

          {pendiente && (
            <>
              <Card>
                <h2 className="mb-4 font-semibold">{tr("Agregar bono o deducción")}</h2>
                <Formulario accion={agregarConceptoAccion.bind(null, p.id)} enviar={tr("Agregar")} className="grid gap-3 sm:grid-cols-2">
                  <Campo etiqueta={tr("Tipo")}><Select name="tipo" defaultValue="BONO"><option value="BONO">{tr("Bono")}</option><option value="DEDUCCION">{tr("Deducción")}</option></Select></Campo>
                  <Campo etiqueta={tr("Monto")}><Input name="monto" inputMode="decimal" required /></Campo>
                  <Campo etiqueta={tr("Concepto")} className="sm:col-span-2"><Input name="concepto" placeholder={tr("Puntualidad, IMSS, anticipo…")} required /></Campo>
                </Formulario>
              </Card>
              <Card>
                <h2 className="mb-1 font-semibold">{tr("Pagar")}</h2>
                <p className="mb-3 text-xs text-muted">{tr("Antes de pagar se recalcula con la asistencia de este momento, para no pagar cifras viejas.")}</p>
                <Formulario accion={marcarPagadoAccion.bind(null, p.id)} enviar={tr("Marcar como pagado")} className="grid gap-3 sm:grid-cols-2">
                  <Campo etiqueta={tr("Método")}><Select name="metodo" defaultValue="TRANSFERENCIA">{Object.entries(METODOS_PAGO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
                  <Campo etiqueta={tr("Referencia")}><Input name="referencia" placeholder={tr("Folio de transferencia")} /></Campo>
                  {conGastos && (
                    <Campo etiqueta={tr("Sale de la cuenta")} className="sm:col-span-2">
                      <Select name="cuentaId" defaultValue="" required><option value="" disabled>{tr("Elegir cuenta…")}</option>{cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.moneda})</option>)}</Select>
                    </Campo>
                  )}
                </Formulario>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Formulario accion={recalcularPagoAccion.bind(null, p.id)} enviar={tr("Recalcular")} variante="suave" className="inline"><span /></Formulario>
                </div>
              </Card>
            </>
          )}
          {p.estado !== "CANCELADO" && (
            <BotonAccion etiqueta={p.estado === "PAGADO" ? tr("Cancelar pago (ya pagado)") : tr("Cancelar pago")} variante="peligro"
              confirmar={p.estado === "PAGADO" ? tr("Este pago ya está marcado como pagado. ¿Cancelarlo de todos modos?") : tr("¿Cancelar este pago?")} accion={cancelarPagoAccion.bind(null, p.id)} />
          )}
        </div>

        <Card>
          <h2 className="mb-1 font-semibold">{tr("Asistencia del periodo")}</h2>
          <p className="mb-3 text-xs text-muted">{p.diasTrabajados}{tr(" trabajados · ")}{p.diasFalta} {tr(p.diasFalta === 1 ? "falta" : "faltas")} · {p.diasSinRegistro}{tr(" sin registro · ")}{p.diasPeriodo}{tr(" días")}</p>
          <Tabla>
            <thead><tr><Th>{tr("Día")}</Th><Th>{tr("Estado")}</Th><Th>{tr("Origen")}</Th></tr></thead>
            <tbody>
              {dias.map((d) => (
                <tr key={d.fecha}>
                  <Td className="whitespace-nowrap">{fechaCorta(localeDe(tr.idioma)).format(new Date(`${d.fecha}T00:00:00Z`))}</Td>
                  <Td>{d.estado === "SIN_REGISTRO" ? (d.fecha >= hoy ? <span className="text-muted">{d.fecha === hoy ? tr("Hoy") : tr("Por venir")}</span> : <span className="text-amber-700 dark:text-amber-300">{tr("Sin registro")}</span>) : tr(ESTADOS_DIA[d.estado])}</Td>
                  <Td className="text-xs text-muted">{d.origen === "checada" ? tr("Checada") : d.origen === "manual" ? tr("Corregido") : "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Tabla>
        </Card>
      </div>
    </>
  );
}
