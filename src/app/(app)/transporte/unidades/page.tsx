import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { Campo, Card, Input, Insignia, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { FotoEmbarcacion } from "@/components/foto-embarcacion";
import { urlFoto } from "@/lib/storage/reglas";
import { alternarUnidadAccion, confirmarFotoUnidadAccion, guardarUnidadAccion, prepararFotoUnidadAccion, quitarFotoUnidadAccion } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Flota terrestre · Transporte")} · FleetNautic` };
}

async function CamposUnidad({ v }: { v?: { nombre: string; placas: string | null; capacidad: number; notas: string | null } }) {
  const tr = await getT();
  return (
    <div className="space-y-3">
      <Campo etiqueta={tr("Nombre")}><Input name="nombre" defaultValue={v?.nombre} placeholder={tr("Van 1")} required /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta={tr("Capacidad (pasajeros)")}><Input type="number" name="capacidad" min={1} max={200} defaultValue={v?.capacidad} required /></Campo>
        <Campo etiqueta={tr("Placas")}><Input name="placas" defaultValue={v?.placas ?? ""} /></Campo>
      </div>
      <Campo etiqueta={tr("Notas")}><Input name="notas" defaultValue={v?.notas ?? ""} /></Campo>
    </div>
  );
}

export default async function UnidadesPage() {
  const tr = await getT();
  const s = await requireModulo("transporte", "transporte:ver");
  const gestionar = puede(s.rol, "transporte:gestionar");
  const unidades = await withTenant(s.tenantId, (tx) => tx.unidadTransporte.findMany({ orderBy: [{ activa: "desc" }, { nombre: "asc" }] }));
  return (
    <>
      <PageHeader titulo={tr("Flota terrestre")} sub={tr("Camionetas y vehículos con los que haces los traslados")} />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div>
          {unidades.length === 0 ? <Vacio>{tr("Aún no hay unidades. Agrega la primera.")}</Vacio> : (
            <Tabla>
              <thead><tr><Th>{tr("Foto")}</Th><Th>{tr("Unidad")}</Th><Th>{tr("Capacidad")}</Th><Th>{tr("Placas")}</Th>{gestionar && <Th />}</tr></thead>
              <tbody>
                {unidades.map((u) => (
                  <tr key={u.id} className={u.activa ? "" : "opacity-60"}>
                    <Td className="w-24">
                      {u.fotoRuta
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={urlFoto(u.fotoRuta)!} alt={u.nombre} loading="lazy" className="h-14 w-20 rounded-md border border-line object-cover" />
                        : <span className="flex h-14 w-20 items-center justify-center rounded-md border border-dashed border-line text-[10px] text-muted">{tr("Sin foto")}</span>}
                    </Td>
                    <Td className="font-medium">{u.nombre}{!u.activa && <> <Insignia>{tr("Inactiva")}</Insignia></>}
                      {gestionar && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-normal text-brand">{tr("Editar")}</summary>
                          <div className="mt-3 space-y-4 font-normal">
                            <FotoEmbarcacion embarcacionId={u.id} url={urlFoto(u.fotoRuta)} puedeEditar compacta acciones={{ preparar: prepararFotoUnidadAccion, confirmar: confirmarFotoUnidadAccion, quitar: quitarFotoUnidadAccion }} />
                            <Formulario accion={guardarUnidadAccion.bind(null, u.id)}><CamposUnidad v={u} /></Formulario>
                          </div>
                        </details>
                      )}
                    </Td>
                    <Td>{u.capacidad} pax</Td>
                    <Td>{u.placas ?? "—"}</Td>
                    {gestionar && <Td><BotonAccion etiqueta={u.activa ? tr("Desactivar") : tr("Activar")} accion={alternarUnidadAccion.bind(null, u.id, !u.activa)} /></Td>}
                  </tr>
                ))}
              </tbody>
            </Tabla>
          )}
        </div>
        {gestionar && (
          <Card>
            <h2 className="mb-4 font-semibold">{tr("Nueva unidad")}</h2>
            <Formulario accion={guardarUnidadAccion.bind(null, null)} enviar={tr("Crear unidad")}><CamposUnidad /></Formulario>
          </Card>
        )}
      </div>
    </>
  );
}
