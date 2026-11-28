import Link from "next/link";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { dinero } from "@/lib/fechas";
import { TIPOS_EMBARCACION } from "@/lib/etiquetas";
import { Card, Campo, Input, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { crearTarifa, eliminarTarifa, guardarPrecioCasaAccion } from "../flota/actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Tarifas")} · FleetNautic` };
}

/** Las tarifas de todas las embarcaciones en un solo lugar (también se pueden editar desde la ficha de cada una). */
export default async function TarifasPage() {
  const tr = await getT();
  const s = await requireModulo("flota");
  const editar = puede(s.rol, "flota:escribir");
  const flota = await withTenant(s.tenantId, (tx) =>
    tx.embarcacion.findMany({ orderBy: { nombre: "asc" }, include: { tarifas: { orderBy: { duracionMin: "asc" } } } }));
  return (
    <>
      <PageHeader titulo={tr("Tarifas")} sub={tr("Precio de cada tour por embarcación")} />
      {flota.length === 0 ? <Vacio>{tr("Aún no registras embarcaciones. ")}<Link href="/flota/nueva" className="text-brand underline">{tr("Agrega la primera")}</Link>{tr(" para ponerle tarifas.")}</Vacio> : (
        <div className="space-y-6">
          {flota.map((e) => (
            <Card key={e.id}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ background: e.color }} />
                  <Link href={`/flota/${e.id}`} className="font-semibold hover:underline">{e.nombre}</Link>
                  <span className="text-sm text-muted">{tr(TIPOS_EMBARCACION[e.tipo])}{tr(" · hasta ")}{e.capacidad} pax</span>
                </div>
              </div>
              {e.tarifas.length === 0 ? <Vacio>{tr("Sin tarifas.")}</Vacio> : (
                <Tabla>
                  <thead><tr><Th>{tr("Nombre")}</Th><Th>{tr("Duración")}</Th><Th>{tr("Precio")}</Th><Th>{tr("Sobre precio casa")}</Th><Th /></tr></thead>
                  <tbody>
                    {e.tarifas.map((t) => (
                      <tr key={t.id}>
                        <Td>{t.nombre}</Td><Td>{t.duracionMin / 60}{tr(" h")}</Td><Td>{dinero(t.precioCentavos, s.moneda)}</Td>
                        <Td className="text-xs">{e.precioCasaCentavos == null ? <span className="text-muted">—</span> : (
                          <span className={t.precioCentavos >= e.precioCasaCentavos ? "text-emerald-700 dark:text-emerald-300" : "font-medium text-red-600"}>
                            {t.precioCentavos >= e.precioCasaCentavos ? "+" : "−"}{dinero(Math.abs(t.precioCentavos - e.precioCasaCentavos), s.moneda)}
                          </span>)}</Td>
                        <Td>{editar && <BotonAccion accion={eliminarTarifa.bind(null, e.id, t.id)} etiqueta={tr("Quitar")} variante="peligro" confirmar={tr("¿Quitar esta tarifa?")} />}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Tabla>
              )}
              <div className="mt-4 rounded-lg border border-line bg-background p-3">
                <p className="mb-2 text-sm font-medium">{tr("Precio casa ")}<span className="font-normal text-muted">{tr("· lo mínimo que debes recibir por un tour; base de las comisiones sobre balance")}</span></p>
                {editar ? (
                  <Formulario accion={guardarPrecioCasaAccion.bind(null, e.id)} enviar={tr("Guardar precio casa")} className="grid gap-3 sm:grid-cols-3">
                    <Campo etiqueta={tr("Precio casa ({0})", { 0: s.moneda })}><Input name="precioCasa" inputMode="decimal" defaultValue={e.precioCasaCentavos != null ? String(e.precioCasaCentavos / 100) : ""} placeholder={tr("Sin configurar")} /></Campo>
                    <Campo etiqueta={tr("Pax incluidos")}><Input name="paxIncluidosCasa" type="number" min={1} defaultValue={e.paxIncluidosCasa ?? ""} /></Campo>
                    <Campo etiqueta={tr("Extra por pax ({0})", { 0: s.moneda })}><Input name="extraPaxCasa" inputMode="decimal" defaultValue={e.extraPaxCasaCentavos != null ? String(e.extraPaxCasaCentavos / 100) : ""} /></Campo>
                  </Formulario>
                ) : (
                  <p className="text-sm text-muted">{e.precioCasaCentavos != null ? dinero(e.precioCasaCentavos, s.moneda) : tr("Sin configurar")}</p>
                )}
              </div>
              {editar && (
                <Formulario accion={crearTarifa.bind(null, e.id)} enviar={tr("Agregar tarifa")} className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Campo etiqueta={tr("Nombre")}><Input name="nombre" placeholder={tr("Tour 4 horas")} required /></Campo>
                  <Campo etiqueta={tr("Horas")}><Input name="horas" type="number" step="0.5" min="0.5" defaultValue="4" required /></Campo>
                  <Campo etiqueta={tr("Precio ({0})", { 0: s.moneda })}><Input name="precio" inputMode="decimal" placeholder="9500" required /></Campo>
                </Formulario>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
