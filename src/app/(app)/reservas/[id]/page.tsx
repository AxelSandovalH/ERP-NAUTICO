import Link from "next/link";
import { notFound } from "next/navigation";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { aIso, dinero, fechaLarga, diaLocal } from "@/lib/fechas";
import { minutosAHora } from "@/lib/reservas/disponibilidad";
import { ESTADOS_RESERVA, METODOS_PAGO, ORIGENES, TONO_RESERVA } from "@/lib/etiquetas";
import { BotonLink, Card, Campo, Input, Insignia, PageHeader, Select, Tabla, Td, Th } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { cambiarBeneficiario, cambiarEstado, eliminarPago, registrarPago } from "../actions";
import { ROLES_TRIPULANTE, ESTADOS_COMISION } from "@/lib/etiquetas";
import { FormAsignarTripulante } from "@/components/form-asignar-tripulante";
import { quitarTripulante } from "../../tripulacion/actions";
import { horaLlegadaPorDefecto } from "@/lib/tripulacion/asignar";
import { trasladosDeReserva } from "@/lib/transporte/servicio";
import { ESTADOS_FACTURA, TONO_FACTURA } from "@/lib/facturacion/impuestos";
import { ESTADOS_TRASLADO, TIPOS_TRASLADO, TONO_TRASLADO } from "@/lib/transporte/horario";
import { getT } from "@/lib/i18n/server";

const SIGUIENTES: Record<string, { a: "PENDIENTE" | "CONFIRMADA" | "COMPLETADA" | "CANCELADA"; etiqueta: string; peligro?: boolean }[]> = {
  PENDIENTE: [{ a: "CONFIRMADA", etiqueta: "Confirmar" }, { a: "CANCELADA", etiqueta: "Cancelar", peligro: true }],
  CONFIRMADA: [{ a: "COMPLETADA", etiqueta: "Marcar completada" }, { a: "CANCELADA", etiqueta: "Cancelar", peligro: true }],
  COMPLETADA: [],
  CANCELADA: [{ a: "PENDIENTE", etiqueta: "Reactivar" }],
};

export default async function ReservaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; vista?: string; fecha?: string }> }) {
  const tr = await getT();
  const { id } = await params;
  const sp = await searchParams;
  const s = await requireModulo("reservas");
  const conTripulacion = s.modulos.includes("tripulacion");
  const conComisiones = s.modulos.includes("comisiones");
  const conIngresos = s.modulos.includes("ingresos");
  const conTransporte = s.modulos.includes("transporte") && puede(s.rol, "transporte:ver");
  const conFacturacion = s.modulos.includes("facturacion") && puede(s.rol, "facturacion:ver");
  const { r, tripulantes, beneficiarios, cuentas, traslados, facturas } = await withTenant(s.tenantId, async (tx) => {
    const r = await tx.reserva.findUnique({
      where: { id },
      include: {
        cliente: true, embarcacion: true, tarifa: true, creador: true, pagos: { orderBy: { pagadoEn: "asc" } },
        beneficiario: true, comision: true,
        tripulantes: { include: { tripulante: true }, orderBy: { rol: "asc" } },
      },
    });
    const tripulantes = conTripulacion && r
      ? await tx.tripulante.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, include: { embarcaciones: { select: { embarcacionId: true } } } })
      : [];
    const beneficiarios = conComisiones && r ? await tx.beneficiario.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }) : [];
    const cuentas = conIngresos && r ? await tx.cuenta.findMany({ where: { activa: true }, orderBy: { nombre: "asc" } }) : [];
    const traslados = conTransporte && r ? await trasladosDeReserva(tx, r.id) : [];
    const facturas = conFacturacion && r ? await tx.facturaEmitida.findMany({ where: { reservaId: r.id }, orderBy: { creadoEn: "desc" } }) : [];
    return { r, tripulantes, beneficiarios, cuentas, traslados, facturas };
  });
  if (!r) notFound();
  const pagado = r.pagos.reduce((a, p) => a + p.montoCentavos, 0);
  const saldo = r.totalCentavos - pagado;
  const escribir = puede(s.rol, "reservas:escribir");
  const cobrar = puede(s.rol, "reservas:cobrar");
  const asignar = conTripulacion && puede(s.rol, "tripulacion:asignar") && r.estado !== "CANCELADA";
  const adminComisiones = conComisiones && puede(s.rol, "comisiones:administrar");
  // Un vendedor ve la comisión solo si es la suya
  const verComision = conComisiones && r.comision && (adminComisiones || r.beneficiario?.usuarioId === s.usuarioId);
  const asignables = tripulantes
    .filter((t) => !r.tripulantes.some((a) => a.tripulanteId === t.id))
    .map((t) => ({ t, fijo: t.embarcaciones.some((e) => e.embarcacionId === r.embarcacionId) }))
    .sort((a, b) => Number(b.fijo) - Number(a.fijo))
    .map(({ t, fijo }) => ({ id: t.id, etiqueta: `${t.nombre} ${t.apellido} · ${tr(ROLES_TRIPULANTE[t.rol])}${fijo ? tr(" · fijo") : ""}`, rol: t.rol }));
  const volver = sp.from === "calendario" && s.modulos.includes("calendario")
    ? `/calendario?vista=${encodeURIComponent(sp.vista ?? "dayGridMonth")}${sp.fecha ? `&fecha=${encodeURIComponent(sp.fecha)}` : ""}`
    : null;
  return (
    <>
      {volver && <Link href={volver} className="mb-3 inline-block text-sm text-muted hover:text-foreground">{tr("← Volver al calendario")}</Link>}
      <PageHeader titulo={tr("Reserva #{0}", { 0: r.folio })} sub={fechaLarga(r.fecha.toISOString().slice(0, 10), tr.idioma)}
        acciones={escribir && SIGUIENTES[r.estado].map((x) => (
          <BotonAccion key={x.a} etiqueta={tr(x.etiqueta)} variante={x.peligro ? "peligro" : "primario"}
            confirmar={x.peligro ? tr("¿Cancelar esta reserva? Se libera el horario.") : undefined}
            accion={cambiarEstado.bind(null, r.id, x.a)} />
        ))} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">{tr("Detalle")}</h2>
            <Insignia tono={TONO_RESERVA[r.estado]}>{tr(ESTADOS_RESERVA[r.estado])}</Insignia>
          </div>
          <dl className="grid grid-cols-[130px_1fr] gap-y-2 text-sm">
            <dt className="text-muted">{tr("Embarcación")}</dt><dd>{r.embarcacion.nombre}</dd>
            <dt className="text-muted">{tr("Horario")}</dt><dd>{minutosAHora(r.inicioMin)} – {minutosAHora(r.finMin)}</dd>
            <dt className="text-muted">{tr("Pasajeros")}</dt><dd>{r.pax}</dd>
            <dt className="text-muted">{tr("Tarifa")}</dt><dd>{r.tarifa?.nombre ?? tr("Precio libre")}</dd>
            <dt className="text-muted">{tr("Origen")}</dt><dd>{tr(ORIGENES[r.origen])}</dd>
            <dt className="text-muted">{tr("Cliente")}</dt><dd><Link href={`/clientes/${r.clienteId}`} className="text-brand">{r.cliente.nombre}</Link>{r.cliente.telefono ? ` · ${r.cliente.telefono}` : ""}</dd>
            <dt className="text-muted">{tr("Creada por")}</dt><dd>{r.creador?.nombre ?? "—"}</dd>
            {r.notas && (<><dt className="text-muted">{tr("Notas")}</dt><dd className="whitespace-pre-wrap">{r.notas}</dd></>)}
          </dl>
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">{tr("Pagos")}</h2>
          <div className="mb-4 grid grid-cols-3 gap-3 text-center text-sm">
            <div><p className="text-muted">{tr("Total")}</p><p className="font-semibold">{dinero(r.totalCentavos, s.moneda)}</p></div>
            <div><p className="text-muted">{tr("Pagado")}</p><p className="font-semibold">{dinero(pagado, s.moneda)}</p></div>
            <div><p className="text-muted">{tr("Saldo")}</p><p className="font-semibold">{dinero(saldo, s.moneda)}</p></div>
          </div>
          {r.pagos.length > 0 && (
            <Tabla>
              <thead><tr><Th>{tr("Fecha")}</Th><Th>{tr("Método")}</Th><Th>{tr("Monto")}</Th><Th /></tr></thead>
              <tbody>
                {r.pagos.map((p) => (
                  <tr key={p.id}>
                    <Td>{p.pagadoEn.toISOString().slice(0, 10)}</Td><Td>{tr(METODOS_PAGO[p.metodo])}{p.referencia ? ` · ${p.referencia}` : ""}</Td>
                    <Td>{dinero(p.montoCentavos, s.moneda)}</Td>
                    <Td>{cobrar && <BotonAccion etiqueta={tr("Quitar")} variante="peligro" confirmar={tr("¿Eliminar este pago?")} accion={eliminarPago.bind(null, r.id, p.id)} />}</Td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
          )}
          {cobrar && r.estado !== "CANCELADA" && saldo > 0 && (
            <Formulario accion={registrarPago.bind(null, r.id)} enviar={tr("Registrar pago")} className="mt-4 grid gap-3 sm:grid-cols-3">
              <Campo etiqueta={tr("Monto")}><Input name="monto" inputMode="decimal" defaultValue={String(saldo / 100)} required /></Campo>
              <Campo etiqueta={tr("Método")}>
                <Select name="metodo">{Object.entries(METODOS_PAGO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select>
              </Campo>
              <Campo etiqueta={tr("Referencia")}><Input name="referencia" /></Campo>
              {conIngresos && (
                <Campo etiqueta={tr("Entra a la cuenta")} className="sm:col-span-3">
                  <Select name="cuentaId" defaultValue=""><option value="">{tr("Según el método (cuenta por defecto)")}</option>{cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.moneda})</option>)}</Select>
                </Campo>
              )}
            </Formulario>
          )}
        </Card>

        {conTripulacion && (
          <Card>
            <h2 className="mb-4 font-semibold">{tr("Tripulación")}</h2>
            {r.tripulantes.length === 0 ? <p className="text-sm text-muted">{tr("Sin tripulación asignada.")}</p> : (
              <Tabla>
                <thead><tr><Th>{tr("Nombre")}</Th><Th>{tr("Rol")}</Th><Th>{tr("Llegada")}</Th><Th /></tr></thead>
                <tbody>
                  {r.tripulantes.map((a) => (
                    <tr key={a.tripulanteId}>
                      <Td><Link href={`/tripulacion/${a.tripulanteId}`} className="text-brand">{a.tripulante.nombre} {a.tripulante.apellido}</Link></Td>
                      <Td>{tr(ROLES_TRIPULANTE[a.rol])}</Td><Td>{a.horaLlegada ?? "—"}</Td>
                      <Td>{asignar && <BotonAccion etiqueta={tr("Quitar")} variante="peligro" accion={quitarTripulante.bind(null, r.id, a.tripulanteId)} />}</Td>
                    </tr>
                  ))}
                </tbody>
              </Tabla>
            )}
            {asignar && <FormAsignarTripulante reservaId={r.id} opciones={asignables} horaLlegada={horaLlegadaPorDefecto(r.inicioMin)} />}
          </Card>
        )}

        {conFacturacion && (
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">{tr("Factura")}</h2>
              {puede(s.rol, "facturacion:emitir") && !facturas.some((f) => f.estado !== "CANCELADA") && saldo <= 0 && r.estado !== "CANCELADA" && <BotonLink href={`/facturacion/nueva?reserva=${r.id}`} variante="suave">{tr("Facturar")}</BotonLink>}
            </div>
            {facturas.length === 0 ? <p className="text-sm text-muted">{saldo <= 0 && r.totalCentavos > 0 ? tr("Cobrada y sin factura.") : tr("Se puede facturar cuando esté cobrada por completo.")}</p> : (
              <ul className="space-y-2 text-sm">
                {facturas.map((f) => <li key={f.id} className="flex items-center justify-between gap-2"><Link href={`/facturacion/${f.id}`} className="text-brand">{diaLocal(f.creadoEn, s.zonaHoraria)} · {dinero(f.totalCentavos, s.moneda)}</Link><Insignia tono={TONO_FACTURA[f.estado]}>{tr(ESTADOS_FACTURA[f.estado])}</Insignia></li>)}
              </ul>
            )}
          </Card>
        )}

        {conTransporte && (
          <Card>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-semibold">{tr("Transporte")}</h2>
              {puede(s.rol, "transporte:gestionar") && r.estado !== "CANCELADA" && <BotonLink href={`/transporte/nuevo?reserva=${r.id}`} variante="suave">{tr("Agregar traslado")}</BotonLink>}
            </div>
            {traslados.length === 0 ? <p className="text-sm text-muted">{tr("Sin traslados para esta reserva.")}</p> : (
              <Tabla>
                <thead><tr><Th>{tr("Cuándo")}</Th><Th>{tr("Ruta")}</Th><Th>{tr("Unidad · Chofer")}</Th><Th>{tr("Estado")}</Th></tr></thead>
                <tbody>
                  {traslados.map((t) => (
                    <tr key={t.id}>
                      <Td className="whitespace-nowrap"><Link href={`/transporte/${t.id}`} className="text-brand">{aIso(t.fecha)} {minutosAHora(t.horaMin)}</Link><span className="block text-xs text-muted">{tr(TIPOS_TRASLADO[t.tipo])}</span></Td>
                      <Td className="text-xs">{t.origen}<span className="block text-muted">→ {t.destino}</span></Td>
                      <Td className="text-xs">{t.unidad?.nombre ?? tr("Sin unidad")}<span className="block text-muted">{t.chofer ? t.chofer.nombre : tr("Sin chofer")}</span></Td>
                      <Td><Insignia tono={TONO_TRASLADO[t.estado]}>{tr(ESTADOS_TRASLADO[t.estado])}</Insignia></Td>
                    </tr>
                  ))}
                </tbody>
              </Tabla>
            )}
          </Card>
        )}

        {conComisiones && (verComision || adminComisiones) && (
          <Card>
            <h2 className="mb-4 font-semibold">{tr("Comisión")}</h2>
            {r.comision && verComision ? (
              <dl className="grid grid-cols-[130px_1fr] gap-y-2 text-sm">
                <dt className="text-muted">{tr("Beneficiario")}</dt><dd>{r.beneficiario?.nombre}</dd>
                <dt className="text-muted">{tr("Monto")}</dt><dd className="font-semibold">{dinero(r.comision.montoCentavos, s.moneda)}</dd>
                <dt className="text-muted">{tr("Regla")}</dt><dd>{r.comision.regla ?? "—"}</dd>
                <dt className="text-muted">{tr("Estado")}</dt><dd>{tr(ESTADOS_COMISION[r.comision.estado])}{r.comision.pagadoCentavos > 0 && tr(" · pagado {0}", { 0: dinero(r.comision.pagadoCentavos, s.moneda) })}</dd>
                {r.comision.advertencia && (<><dt className="text-muted">{tr("Aviso")}</dt><dd className="text-amber-700 dark:text-amber-300">{r.comision.advertencia}</dd></>)}
              </dl>
            ) : <p className="text-sm text-muted">{r.beneficiario ? tr("Aún sin comisión calculada.") : tr("Sin beneficiario: esta reserva no genera comisión.")}</p>}
            {adminComisiones && (
              <Formulario accion={cambiarBeneficiario.bind(null, r.id)} enviar={tr("Cambiar beneficiario")} className="mt-4 flex flex-wrap items-end gap-3">
                <Campo etiqueta={tr("Vendedor / agencia")} className="min-w-52 flex-1">
                  <Select name="beneficiarioId" defaultValue={r.beneficiarioId ?? ""}>
                    <option value="">{tr("— Sin comisión —")}</option>
                    {beneficiarios.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                  </Select>
                </Campo>
              </Formulario>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
