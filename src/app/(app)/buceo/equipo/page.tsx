import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { aIso, hoyIso } from "@/lib/fechas";
import { puede } from "@/modules/permisos";
import { permiso } from "@/lib/actividades/modulos";
import { ESTADOS_EQUIPO, TALLAS, TIPOS_EQUIPO, revisionVencida } from "@/lib/buceo/reglas";
import { Campo, Card, Input, Insignia, PageHeader, Select, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { estadoEquipoAccion, guardarEquipoAccion } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Equipo de buceo")} · FleetNautic` };
}

export default async function Pagina() {
  const tr = await getT();
  const s = await requireModulo("buceo", permiso("buceo", "ver"));
  const hoy = hoyIso(s.zonaHoraria);
  const equipo = await withTenant(s.tenantId, (tx) => tx.equipoBuceo.findMany({ orderBy: [{ tipo: "asc" }, { codigo: "asc" }] }));
  const editar = puede(s.rol, permiso("buceo", "escribir"));
  const tono = { DISPONIBLE: "verde", MANTENIMIENTO: "ambar", BAJA: "gris" } as const;
  return (
    <>
      <PageHeader titulo={tr("Equipo de buceo")} sub={tr("Chalecos, reguladores, trajes, aletas, máscaras y tanques con su próxima revisión.")} />
      {editar && (
        <Card className="mb-6">
          <h2 className="mb-3 font-semibold">{tr("Agregar equipo")}</h2>
          <Formulario accion={guardarEquipoAccion.bind(null, null)} enviar={tr("Agregar")}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo etiqueta={tr("Tipo")}><Select name="tipo" defaultValue="CHALECO">{Object.entries(TIPOS_EQUIPO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
              <Campo etiqueta={tr("Código (marcado en la pieza)")}><Input name="codigo" required /></Campo>
              <Campo etiqueta={tr("Talla")}><Select name="talla" defaultValue=""><option value="">—</option>{TALLAS.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Campo>
              <Campo etiqueta={tr("Descripción")}><Input name="descripcion" /></Campo>
              <Campo etiqueta={tr("Mezcla (tanques)")}><Input name="mezcla" placeholder={tr("Aire, Nitrox 32…")} /></Campo>
              <Campo etiqueta={tr("Próxima revisión")}><Input name="proximaRevision" type="date" /></Campo>
            </div>
          </Formulario>
        </Card>
      )}
      {equipo.length === 0 ? <Vacio>{tr("Aún no hay equipo registrado.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Tipo")}</Th><Th>{tr("Código")}</Th><Th>{tr("Talla")}</Th><Th>{tr("Próxima revisión")}</Th><Th>{tr("Estado")}</Th>{editar && <Th>{tr("Acciones")}</Th>}</tr></thead>
          <tbody>
            {equipo.map((q) => {
              const rev = q.proximaRevision ? aIso(q.proximaRevision) : null;
              return (
                <tr key={q.id} className={q.estado === "BAJA" ? "opacity-50" : ""}>
                  <Td>{tr(TIPOS_EQUIPO[q.tipo])}</Td>
                  <Td><span className="font-medium">{q.codigo}</span>{(q.descripcion || q.mezcla) && <span className="block text-xs text-muted">{[q.descripcion, q.mezcla].filter(Boolean).join(" · ")}</span>}</Td>
                  <Td>{q.talla ?? "—"}</Td>
                  <Td>{rev ?? "—"}{revisionVencida(rev, hoy) && <span className="ml-2"><Insignia tono="rojo">{tr("Vencida")}</Insignia></span>}</Td>
                  <Td><Insignia tono={tono[q.estado]}>{tr(ESTADOS_EQUIPO[q.estado])}</Insignia></Td>
                  {editar && (
                    <Td>
                      <div className="flex flex-wrap gap-2">
                        {q.estado !== "DISPONIBLE" && <BotonAccion etiqueta={tr("Disponible")} accion={estadoEquipoAccion.bind(null, q.id, "DISPONIBLE")} />}
                        {q.estado !== "MANTENIMIENTO" && <BotonAccion etiqueta={tr("A mantenimiento")} accion={estadoEquipoAccion.bind(null, q.id, "MANTENIMIENTO")} />}
                        {q.estado !== "BAJA" && <BotonAccion etiqueta={tr("Dar de baja")} variante="peligro" accion={estadoEquipoAccion.bind(null, q.id, "BAJA")} confirmar={tr("¿Dar de baja este equipo?")} />}
                      </div>
                    </Td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
