import { Campo, Card, Input, Insignia, Select } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { NIVELES_BUCEO, TALLAS, TIPOS_EQUIPO, pendientesDeBuceador, preparacionDeSalida, type NivelBuceoId } from "@/lib/buceo/reglas";
import type { detalleBuceo } from "@/lib/buceo/servicio";
import {
  agregarBuceadorAccion, asignarEquipoAccion, eliminarBuceadorAccion, marcarBuceadorAccion, quitarEquipoAccion,
} from "@/app/(app)/buceo/actions";

type Detalle = NonNullable<Awaited<ReturnType<typeof detalleBuceo>>>;

/** Buceadores de la salida: certificación, ficha médica, exención y equipo asignado. */
export function SeccionBuceo({ d, nivelMinimo, editable, equipar }: { d: Detalle; nivelMinimo: NivelBuceoId | null; editable: boolean; equipar: boolean }) {
  const prep = preparacionDeSalida(d.reservas.map((r) => ({ pax: r.pax, estado: r.estado, buceadores: r.buceadores })), nivelMinimo);
  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">Buceadores y equipo</h2>
        <Insignia tono={prep.conAlerta || prep.faltanPorRegistrar ? "ambar" : "verde"}>
          {prep.listos} de {prep.pax} listos{prep.faltanPorRegistrar ? ` · ${prep.faltanPorRegistrar === 1 ? "falta" : "faltan"} ${prep.faltanPorRegistrar} por registrar` : ""}
        </Insignia>
        {nivelMinimo && <span className="text-xs text-muted">Nivel mínimo: {NIVELES_BUCEO[nivelMinimo]}</span>}
      </div>
      {d.reservas.length === 0 && <p className="text-sm text-muted">Cuando haya reservas podrás registrar a cada buceador.</p>}
      <div className="space-y-4">
        {d.reservas.map((r) => (
          <Card key={r.id}>
            <h3 className="mb-2 text-sm font-semibold">{r.cliente.nombre} <span className="font-normal text-muted">· {r.pax} {r.pax === 1 ? "persona" : "personas"} · #{r.folio}</span></h3>
            <ul className="divide-y divide-line">
              {r.buceadores.map((b) => {
                const pend = pendientesDeBuceador(b, nivelMinimo);
                return (
                  <li key={b.id} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{b.nombre}</span>
                      <Insignia tono="gris">{NIVELES_BUCEO[b.nivel]}</Insignia>
                      {b.agencia && <span className="text-xs text-muted">{b.agencia}{b.numeroCertificacion ? ` · ${b.numeroCertificacion}` : ""}</span>}
                      {b.talla && <span className="text-xs text-muted">Talla {b.talla}</span>}
                      {pend.length === 0 ? <Insignia tono="verde">Listo</Insignia> : pend.map((p) => <Insignia key={p} tono="ambar">{p}</Insignia>)}
                    </div>
                    {editable && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <BotonAccion etiqueta={b.fichaMedicaOk ? "Quitar ficha médica" : "Ficha médica OK"} accion={marcarBuceadorAccion.bind(null, b.id, "fichaMedicaOk", !b.fichaMedicaOk)} />
                        <BotonAccion etiqueta={b.exencionFirmada ? "Quitar exención" : "Exención firmada"} accion={marcarBuceadorAccion.bind(null, b.id, "exencionFirmada", !b.exencionFirmada)} />
                        <BotonAccion etiqueta="Quitar buceador" variante="peligro" accion={eliminarBuceadorAccion.bind(null, b.id)} confirmar="¿Quitar a este buceador? También se libera su equipo." />
                      </div>
                    )}
                    <ul className="mt-2 space-y-1 text-xs">
                      {b.equipos.map((a) => (
                        <li key={a.id} className="flex items-center gap-2">
                          <span>{TIPOS_EQUIPO[a.equipo.tipo]} · {a.equipo.codigo}{a.equipo.talla ? ` · ${a.equipo.talla}` : ""}{a.equipo.mezcla ? ` · ${a.equipo.mezcla}` : ""}</span>
                          {equipar && <BotonAccion etiqueta="Quitar" variante="peligro" accion={quitarEquipoAccion.bind(null, a.id)} />}
                        </li>
                      ))}
                    </ul>
                    {equipar && d.equiposLibres.length > 0 && (
                      <Formulario accion={asignarEquipoAccion.bind(null, r.salidaId, b.id)} enviar="Asignar equipo" className="mt-2 flex flex-wrap items-end gap-2">
                        <Campo etiqueta="Equipo libre">
                          <Select name="equipoId" defaultValue="">
                            <option value="">— Elige —</option>
                            {d.equiposLibres.map((q) => <option key={q.id} value={q.id}>{TIPOS_EQUIPO[q.tipo]} · {q.codigo}{q.talla ? ` (${q.talla})` : ""}</option>)}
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
                <summary className="cursor-pointer text-sm font-medium text-brand">Registrar buceador ({r.buceadores.length} de {r.pax})</summary>
                <div className="mt-3">
                  <Formulario accion={agregarBuceadorAccion.bind(null, r.id)} enviar="Agregar buceador">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Campo etiqueta="Nombre"><Input name="nombre" required /></Campo>
                      <Campo etiqueta="Certificación">
                        <Select name="nivel" defaultValue="OPEN_WATER">{Object.entries(NIVELES_BUCEO).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
                      </Campo>
                      <Campo etiqueta="Agencia (PADI, SSI…)"><Input name="agencia" /></Campo>
                      <Campo etiqueta="Número de certificación"><Input name="numeroCertificacion" /></Campo>
                      <Campo etiqueta="Última inmersión"><Input name="ultimaInmersion" type="date" /></Campo>
                      <Campo etiqueta="Talla"><Select name="talla" defaultValue=""><option value="">—</option>{TALLAS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Campo>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="fichaMedicaOk" /> Ficha médica completa</label>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="exencionFirmada" /> Exención firmada</label>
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
