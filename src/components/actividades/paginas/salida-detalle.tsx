import Link from "next/link";
import { notFound } from "next/navigation";
import { requireModulo } from "@/lib/auth/session";
import { CONFIG, permiso, type ModuloActividad } from "@/lib/actividades/modulos";
import { withTenant } from "@/lib/db/tenant";
import { aIso, dinero, fechaLarga } from "@/lib/fechas";
import { puede } from "@/modules/permisos";
import { ESTADOS_RESERVA, METODOS_PAGO, ORIGENES, TONO_RESERVA } from "@/lib/etiquetas";
import { minutosAHora } from "@/lib/reservas/disponibilidad";
import { detalleSalida } from "@/lib/actividades/servicio";
import { detalleBuceo } from "@/lib/buceo/servicio";
import type { NivelBuceoId } from "@/lib/buceo/reglas";
import { SeccionBuceo } from "./seccion-buceo";
import { detallePesca } from "@/lib/pesca/servicio";
import { SeccionPesca } from "./seccion-pesca";
import { saldo } from "@/lib/actividades/reglas";
import { BotonLink, Campo, Card, Input, Insignia, PageHeader, Select, Tabla, Td, Th, Textarea, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { Tile } from "@/components/graficas/tile";
import { CamposSalida } from "../form-salida";
import { cambiarPaxAccion, cancelarReservaAccion, editarSalidaAccion, eliminarPagoAccion, estadoSalidaAccion, pagoAccion, reservarAccion } from "@/app/(app)/actividades/actions";
import { getT } from "@/lib/i18n/server";

export async function SalidaDetalle({ m, id }: { m: ModuloActividad; id: string }) {
  const tr = await getT();
  const cfg = CONFIG[m];
  const s = await requireModulo(m, permiso(m, "ver"));
  const d = await withTenant(s.tenantId, async (tx) => ({
    salida: await detalleSalida(tx, id),
    clientes: await tx.cliente.findMany({ orderBy: { nombre: "asc" }, take: 300, select: { id: true, nombre: true, telefono: true } }),
    embarcaciones: await tx.embarcacion.findMany({ where: { estado: "ACTIVA" }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, capacidad: true } }),
    guias: await tx.tripulante.findMany({ where: { activo: true }, orderBy: [{ rol: "asc" }, { nombre: "asc" }] }),
    buceo: m === "buceo" ? await detalleBuceo(tx, id) : null,
    pesca: m === "pesca" ? await detallePesca(tx, id) : null,
    zonas: m === "pesca" ? await tx.zonaPesca.findMany({ where: { activa: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }) : undefined,
  }));
  const x = d.salida;
  if (!x || x.actividad.tipo !== cfg.tipo) notFound();
  const mon = s.moneda;
  const programada = x.estado === "PROGRAMADA";
  const escribir = puede(s.rol, permiso(m, "escribir")), reservar = puede(s.rol, permiso(m, "reservar")), cobrar = puede(s.rol, permiso(m, "cobrar"));
  const vivas = x.reservas.filter((r) => r.estado !== "CANCELADA");
  const cobrado = vivas.reduce((a, r) => a + r.pagado, 0), porCobrar = vivas.reduce((a, r) => a + saldo(r.totalCentavos, r.pagado), 0);
  const guias = d.guias.map((g) => ({ id: g.id, nombre: `${g.nombre} ${g.apellido}`.trim() }));

  return (
    <>
      <Link href={`${cfg.base}/salidas`} className="mb-3 inline-block text-sm text-muted hover:text-foreground">← {tr(cfg.salidaPlural)}</Link>
      <PageHeader titulo={x.actividad.nombre} sub={`${fechaLarga(aIso(x.fecha), tr.idioma)} · ${minutosAHora(x.inicioMin)}${tr(" a ")}${minutosAHora(x.finMin)}`}
        acciones={<>
          {x.estado === "COMPLETADA" && <Insignia tono="verde">{tr("Completada")}</Insignia>}
          {x.estado === "CANCELADA" && <Insignia tono="rojo">{tr("Cancelada")}</Insignia>}
          {escribir && programada && <BotonAccion etiqueta={tr("Marcar completada")} accion={estadoSalidaAccion.bind(null, m, x.id, "COMPLETADA")} />}
          {escribir && programada && <BotonAccion etiqueta={tr("Cancelar salida")} variante="peligro" accion={estadoSalidaAccion.bind(null, m, x.id, "CANCELADA")} confirmar={tr("Se cancelarán también sus reservas. ¿Cancelar la salida?")} />}
        </>} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Tile etiqueta={tr("Lugares apartados")} valor={tr("{0} de {1}", { 0: x.ocupados, 1: x.cupo })} nota={x.libres ? `${x.libres} ${tr(x.libres === 1 ? "libre" : "libres")}` : tr("Salida llena")} />
        <Tile etiqueta={tr("Cobrado")} valor={dinero(cobrado, mon)} />
        <Tile etiqueta={tr("Por cobrar")} valor={dinero(porCobrar, mon)} nota={tr("{0} por persona", { 0: dinero(x.precioCentavos, mon) })} />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <h2 className="mb-3 font-semibold">{tr("Detalles")}</h2>
          <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
            <dt className="text-muted">{tr("Embarcación")}</dt><dd>{x.embarcacion?.nombre ?? tr("Sin embarcación")}</dd>
            <dt className="text-muted">{tr("Guía")}</dt><dd>{x.guia ? `${x.guia.nombre} ${x.guia.apellido}`.trim() : tr("Sin asignar")}</dd>
            {x.zonaPesca && <><dt className="text-muted">{tr("Zona")}</dt><dd>{x.zonaPesca.nombre}</dd></>}
            <dt className="text-muted">{tr("Punto de encuentro")}</dt><dd>{x.actividad.puntoEncuentro ?? "—"}</dd>
            {x.notas && <><dt className="text-muted">{tr("Notas")}</dt><dd className="whitespace-pre-line">{x.notas}</dd></>}
          </dl>
          {escribir && programada && (
            <details className="mt-4 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-medium text-brand">{tr("Editar salida")}</summary>
              <div className="mt-3">
                <Formulario accion={editarSalidaAccion.bind(null, m, x.id)}>
                  <CamposSalida zonas={d.zonas} embarcaciones={d.embarcaciones} guias={guias} v={{ zonaPescaId: x.zonaPescaId, fecha: aIso(x.fecha), hora: minutosAHora(x.inicioMin), cupo: x.cupo, precioCentavos: x.precioCentavos, embarcacionId: x.embarcacionId, guiaId: x.guiaId, notas: x.notas }} />
                </Formulario>
              </div>
            </details>
          )}
        </Card>

        {reservar && programada && (
          <Card>
            <h2 className="mb-3 font-semibold">{tr("Nueva reserva")}</h2>
            {x.libres === 0 ? <p className="text-sm text-muted">{tr("La salida está llena.")}</p> : (
              <Formulario accion={reservarAccion.bind(null, m, x.id)} enviar={tr("Reservar")}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Campo etiqueta={tr("Cliente existente")} className="sm:col-span-2">
                    <Select name="clienteId" defaultValue=""><option value="">{tr("— Cliente nuevo (llena su nombre) —")}</option>{d.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.telefono ? ` · ${c.telefono}` : ""}</option>)}</Select>
                  </Campo>
                  <Campo etiqueta={tr("Nombre (si es nuevo)")}><Input name="nombre" /></Campo>
                  <Campo etiqueta={tr("Teléfono")}><Input name="telefono" inputMode="tel" /></Campo>
                  <Campo etiqueta={tr("Personas (hasta {0})", { 0: x.libres })}><Input name="pax" type="number" min={1} max={x.libres} defaultValue={Math.min(2, x.libres)} required /></Campo>
                  <Campo etiqueta={tr("Origen")}><Select name="origen" defaultValue="DIRECTO">{Object.entries(ORIGENES).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
                  <Campo etiqueta={tr("Notas")} className="sm:col-span-2"><Textarea name="notas" className="min-h-14" /></Campo>
                </div>
              </Formulario>
            )}
          </Card>
        )}
      </div>

      <h2 className="mb-3 text-lg font-semibold">{tr("Reservas")}</h2>
      {x.reservas.length === 0 ? <Vacio>{tr("Aún no hay reservas en esta salida.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Cliente")}</Th><Th>{tr("Personas")}</Th><Th>{tr("Total")}</Th><Th>{tr("Pagado")}</Th><Th>{tr("Estado")}</Th></tr></thead>
          <tbody>
            {x.reservas.map((r) => {
              const vigente = r.estado !== "CANCELADA" && r.estado !== "COMPLETADA";
              return (
                <tr key={r.id} className={r.estado === "CANCELADA" ? "opacity-50" : ""}>
                  <Td>
                    <span className="font-medium">{r.cliente.nombre}</span> <span className="text-xs text-muted">#{r.folio}</span>
                    <span className="block text-xs text-muted">{[r.cliente.telefono, tr(ORIGENES[r.origen])].filter(Boolean).join(" · ")}</span>
                    {vigente && (cobrar || reservar) && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-normal text-brand">{tr("Cobrar / editar")}</summary>
                        <div className="mt-3 space-y-4 font-normal">
                          {cobrar && (
                            <div>
                              {r.pagos.length > 0 && (
                                <ul className="mb-2 space-y-1 text-xs">
                                  {r.pagos.map((p) => (
                                    <li key={p.id} className="flex items-center justify-between gap-2"><span>{dinero(p.montoCentavos, mon)} · {tr(METODOS_PAGO[p.metodo])}{p.referencia ? ` · ${p.referencia}` : ""}</span><BotonAccion etiqueta={tr("Quitar")} variante="peligro" accion={eliminarPagoAccion.bind(null, m, p.id)} confirmar={tr("¿Eliminar este pago? También se cancela su ingreso.")} /></li>
                                  ))}
                                </ul>
                              )}
                              {saldo(r.totalCentavos, r.pagado) > 0 && (
                                <Formulario accion={pagoAccion.bind(null, m, r.id)} enviar={tr("Registrar pago")} className="grid gap-2 sm:grid-cols-3">
                                  <Campo etiqueta={tr("Monto")}><Input name="monto" inputMode="decimal" defaultValue={String(saldo(r.totalCentavos, r.pagado) / 100)} required /></Campo>
                                  <Campo etiqueta={tr("Método")}><Select name="metodo" defaultValue="EFECTIVO">{Object.entries(METODOS_PAGO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
                                  <Campo etiqueta={tr("Referencia")}><Input name="referencia" /></Campo>
                                </Formulario>
                              )}
                            </div>
                          )}
                          {reservar && programada && (
                            <Formulario accion={cambiarPaxAccion.bind(null, m, r.id)} enviar={tr("Cambiar personas")} className="flex flex-wrap items-end gap-2">
                              <Campo etiqueta={tr("Personas")}><Input name="pax" type="number" min={1} defaultValue={r.pax} className="w-24" /></Campo>
                            </Formulario>
                          )}
                          {reservar && <BotonAccion etiqueta={tr("Cancelar reserva")} variante="peligro" accion={cancelarReservaAccion.bind(null, m, r.id)} confirmar={tr("¿Cancelar esta reserva?")} />}
                        </div>
                      </details>
                    )}
                  </Td>
                  <Td>{r.pax}</Td>
                  <Td className="whitespace-nowrap">{dinero(r.totalCentavos, mon)}</Td>
                  <Td className="whitespace-nowrap">{dinero(r.pagado, mon)}{r.estado !== "CANCELADA" && r.cobro !== "LIQUIDADA" && <span className="block text-xs text-amber-700 dark:text-amber-300">{tr("Debe ")}{dinero(saldo(r.totalCentavos, r.pagado), mon)}</span>}</Td>
                  <Td><Insignia tono={TONO_RESERVA[r.estado]}>{tr(ESTADOS_RESERVA[r.estado])}</Insignia></Td>
                </tr>
              );
            })}
          </tbody>
        </Tabla>
      )}
      {m === "buceo" && d.buceo && <SeccionBuceo d={d.buceo} nivelMinimo={(x.actividad.nivelMinimo as NivelBuceoId | null) ?? null} editable={reservar && programada} equipar={escribir && programada} />}
      {m === "pesca" && d.pesca && <SeccionPesca salidaId={x.id} d={d.pesca} editable={escribir && x.estado !== "CANCELADA"} />}
      {!reservar && !cobrar && <p className="mt-4 text-xs text-muted">{tr("Tu rol puede ver la salida pero no crear reservas ni cobros.")}</p>}
      <p className="mt-6"><BotonLink variante="suave" href={`${cfg.base}/${x.actividadId}`}>{tr("Ver la actividad")}</BotonLink></p>
    </>
  );
}
