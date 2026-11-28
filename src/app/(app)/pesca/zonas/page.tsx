import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { permiso } from "@/lib/actividades/modulos";
import { Campo, Card, Input, Insignia, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { alternarZonaAccion, guardarZonaAccion } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Zonas de pesca")} · FleetNautic` };
}

export default async function Pagina() {
  const tr = await getT();
  const s = await requireModulo("pesca", permiso("pesca", "ver"));
  const zonas = await withTenant(s.tenantId, (tx) => tx.zonaPesca.findMany({ orderBy: [{ activa: "desc" }, { nombre: "asc" }] }));
  const editar = puede(s.rol, permiso("pesca", "escribir"));
  return (
    <>
      <PageHeader titulo={tr("Zonas de pesca")} sub={tr("Los bancos y áreas a donde sales; se eligen al programar cada salida.")} />
      {editar && (
        <Card className="mb-6">
          <h2 className="mb-3 font-semibold">{tr("Agregar zona")}</h2>
          <Formulario accion={guardarZonaAccion.bind(null, null)} enviar={tr("Agregar")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta={tr("Nombre")}><Input name="nombre" required /></Campo>
              <Campo etiqueta={tr("Descripción")}><Input name="descripcion" /></Campo>
            </div>
          </Formulario>
        </Card>
      )}
      {zonas.length === 0 ? <Vacio>{tr("Aún no hay zonas registradas.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Zona")}</Th><Th>{tr("Estado")}</Th>{editar && <Th>{""}</Th>}</tr></thead>
          <tbody>
            {zonas.map((z) => (
              <tr key={z.id} className={z.activa ? "" : "opacity-50"}>
                <Td><span className="font-medium">{z.nombre}</span>{z.descripcion && <span className="block text-xs text-muted">{z.descripcion}</span>}</Td>
                <Td><Insignia tono={z.activa ? "verde" : "gris"}>{z.activa ? tr("Activa") : tr("Inactiva")}</Insignia></Td>
                {editar && <Td><BotonAccion etiqueta={z.activa ? tr("Desactivar") : tr("Activar")} accion={alternarZonaAccion.bind(null, z.id, !z.activa)} /></Td>}
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
