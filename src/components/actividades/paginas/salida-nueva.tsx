import { requireModulo } from "@/lib/auth/session";
import { CONFIG, permiso, type ModuloActividad } from "@/lib/actividades/modulos";
import { withTenant } from "@/lib/db/tenant";
import { esIso, hoyIso } from "@/lib/fechas";
import { Card, PageHeader } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { CamposSalida } from "../form-salida";
import { programarSalidaAccion } from "@/app/(app)/actividades/actions";
import { getT } from "@/lib/i18n/server";

export async function SalidaNueva({ m, actividad, fecha }: { m: ModuloActividad; actividad?: string; fecha?: string }) {
  const tr = await getT();
  const cfg = CONFIG[m];
  const q = { actividad, fecha };
  const s = await requireModulo(m, permiso(m, "escribir"));
  const d = await withTenant(s.tenantId, async (tx) => ({
    actividades: await tx.actividad.findMany({ where: { tipo: cfg.tipo, activa: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    embarcaciones: await tx.embarcacion.findMany({ where: { estado: "ACTIVA" }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, capacidad: true } }),
    guias: await tx.tripulante.findMany({ where: { activo: true }, orderBy: [{ rol: "asc" }, { nombre: "asc" }] }),
    zonas: m === "pesca" ? await tx.zonaPesca.findMany({ where: { activa: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }) : undefined,
  }));
  return (
    <>
      <PageHeader titulo={tr("Programar salida")} sub={tr("Una fecha y hora para una actividad, con su cupo")} />
      <Card>
        <Formulario accion={programarSalidaAccion.bind(null, m)} enviar={tr("Programar salida")}>
          <CamposSalida zonas={d.zonas} actividades={d.actividades} embarcaciones={d.embarcaciones} guias={d.guias.map((g) => ({ id: g.id, nombre: `${g.nombre} ${g.apellido}`.trim() }))}
            v={{ actividadId: q.actividad, fecha: esIso(q.fecha) ? q.fecha : hoyIso(s.zonaHoraria) }} />
        </Formulario>
      </Card>
    </>
  );
}
