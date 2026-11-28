import { Campo, Card, Input, Insignia, Select } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { NIVELES_BUCEO, TALLAS, TIPOS_EQUIPO, pendientesDeBuceador, preparacionDeSalida, type NivelBuceoId } from "@/lib/buceo/reglas";
import type { detalleBuceo } from "@/lib/buceo/servicio";
import {
  agregarBuceadorAccion, asignarEquipoAccion, eliminarBuceadorAccion, marcarBuceadorAccion, quitarEquipoAccion,
} from "@/app/(app)/buceo/actions";
import { getT } from "@/lib/i18n/server";

type Detalle = NonNullable<Awaited<ReturnType<typeof detalleBuceo>>>;

/** Buceadores de la salida: certificación, ficha médica, exención y equipo asignado. */
export async function SeccionBuceo({ d, nivelMinimo, editable, equipar }: { d: Detalle; nivelMinimo: NivelBuceoId | null; editable: boolean; equipar: boolean }) {
  const tr = await getT();
  const prep = preparacionDeSalida(d.reservas.map((r) => ({ pax: r.pax, estado: r.estado, buceadores: r.buceadores })), nivelMinimo);
  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">{tr("Buceadores y equipo")}</h2>
        <Insignia tono={prep.conAlerta || prep.faltanPorRegistrar ? "ambar" : "verde"}>
          {prep.listos}{tr(" de ")}{prep.pax}{tr(" listos")}{prep.faltanPorRegistrar ? tr(" · {0} {1} por registrar", { 0: tr(prep.faltanPorRegistrar === 1 ? "falta" : "faltan"), 1: prep.faltanPorRegistrar }) : ""}
        </Insignia>
        {nivelMinimo && <span className="text-xs text-muted">{tr("Nivel mínimo: ")}{tr(NIVELES_BUCEO[nivelMinimo])}</span>}
      </div>
      {d.reservas.length === 0 && <p className="text-sm text-muted">{tr("Cuando haya reservas podrás registrar a cada buceador.")}</p>}
      <div className="space-y-4">
        {d.reservas.map((r) => (
          <Card key={r.id}>
            <h3 className="mb-2 text-sm font-semibold">{r.cliente.nombre} <span className="font-normal text-muted">· {r.pax} {tr(r.pax === 1 ? "persona" : "personas")} · #{r.folio}</span></h3>
            <ul className="divide-y divide-line">
              {r.buceadores.map((b) => {
                const pend = pendientesDeBuceador(b, nivelMinimo);
                return (
                  <li key={b.id} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{b.nombre}</span>
                      <Insignia tono="gris">{tr(NIVELES_BUCEO[b.nivel])}</Insignia>
                      {b.agencia && <span className="text-xs text-muted">{b.agencia}{b.numeroCertificacion ? ` · ${b.numeroCertificacion}` : ""}</span>}
                      {b.talla && <span className="text-xs text-muted">{tr("Talla ")}{b.talla}</span>}
                      {pend.length === 0 ? <Insignia tono="verde">{tr("Listo")}</Insignia> : pend.map((p) => <Insignia key={p} tono="ambar">{tr(p)}</Insignia>)}
                    </div>
                    {editable && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <BotonAccion etiqueta={b.fichaMedicaOk ? tr("Quitar ficha médica") : tr("Ficha médica OK")} accion={marcarBuceadorAccion.bind(null, b.id, "fichaMedicaOk", !b.fichaMedicaOk)} />
                        <BotonAccion etiqueta={b.exencionFirmada ? tr("Quitar exención") : tr("Exención firmada")} accion={marcarBuceadorAccion.bind(null, b.id, "exencionFirmada", !b.exencionFirmada)} />
                        <BotonAccion etiqueta={tr("Quitar buceador")} variante="peligro" accion={eliminarBuceadorAccion.bind(null, b.id)} confirmar={tr("¿Quitar a este buceador? También se libera su equipo.")} />
                      </div>
                    )}
                    <ul className="mt-2 space-y-1 text-xs">
                      {b.equipos.map((a) => (
                        <li key={a.id} className="flex items-center gap-2">
                          <span>{tr(TIPOS_EQUIPO[a.equipo.tipo])} · {a.equipo.codigo}{a.equipo.talla ? ` · ${a.equipo.talla}` : ""}{a.equipo.mezcla ? ` · ${a.equipo.mezcla}` : ""}</span>
                          {equipar && <BotonAccion etiqueta={tr("Quitar")} variante="peligro" accion={quitarEquipoAccion.bind(null, a.id)} />}
                        </li>
                      ))}
                    </ul>
                    {equipar && d.equiposLibres.length > 0 && (
                      <Formulario accion={asignarEquipoAccion.bind(null, r.salidaId, b.id)} enviar={tr("Asignar equipo")} className="mt-2 flex flex-wrap items-end gap-2">
                        <Campo etiqueta={tr("Equipo libre")}>
                          <Select name="equipoId" defaultValue="">
                            <option value="">{tr("— Elige —")}</option>
                            {d.equiposLibres.map((q) => <option key={q.id} value={q.id}>{tr(TIPOS_EQUIPO[q.tipo])} · {q.codigo}{q.talla ? ` (${q.talla})` : ""}</option>)}
                          </Select>
                        </Campo>
                      </Formulario>
                    )}
                  </li>
                );
              })}
            </ul>
            {editable && r.buceadores.length < r.pax && (
              <details className="mt-2 border-t border-line pt-3">
                <summary className="cursor-pointer text-sm font-medium text-brand">{tr("Registrar buceador (")}{r.buceadores.length}{tr(" de ")}{r.pax})</summary>
                <div className="mt-3">
                  <Formulario accion={agregarBuceadorAccion.bind(null, r.id)} enviar={tr("Agregar buceador")}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Campo etiqueta={tr("Nombre")}><Input name="nombre" required /></Campo>
                      <Campo etiqueta={tr("Certificación")}>
                        <Select name="nivel" defaultValue="OPEN_WATER">{Object.entries(NIVELES_BUCEO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select>
                      </Campo>
                      <Campo etiqueta={tr("Agencia (PADI, SSI…)")}><Input name="agencia" /></Campo>
                      <Campo etiqueta={tr("Número de certificación")}><Input name="numeroCertificacion" /></Campo>
                      <Campo etiqueta={tr("Última inmersión")}><Input name="ultimaInmersion" type="date" /></Campo>
                      <Campo etiqueta={tr("Talla")}><Select name="talla" defaultValue=""><option value="">—</option>{TALLAS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Campo>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="fichaMedicaOk" />{tr(" Ficha médica completa")}</label>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="exencionFirmada" />{tr(" Exención firmada")}</label>
                    </div>
                  </Formulario>
                </div>
              </details>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}
