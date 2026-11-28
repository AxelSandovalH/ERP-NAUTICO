import Link from "next/link";
import { notFound } from "next/navigation";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { aDate, aIso, dinero, hoyIso } from "@/lib/fechas";
import { puede } from "@/modules/permisos";
import { urlFoto } from "@/lib/storage/reglas";
import { lugaresLibres } from "@/lib/actividades/reglas";
import { CONFIG, permiso, type ModuloActividad } from "@/lib/actividades/modulos";
import { NIVELES_BUCEO } from "@/lib/buceo/reglas";
import { minutosAHora } from "@/lib/reservas/disponibilidad";
import { BotonLink, Card, Insignia, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { FotoEmbarcacion } from "@/components/foto-embarcacion";
import { CamposActividad } from "../form-actividad";
import { alternarActividadAccion, confirmarFotoActividadAccion, guardarActividadAccion, prepararFotoActividadAccion, quitarFotoActividadAccion } from "@/app/(app)/actividades/actions";
import { getT } from "@/lib/i18n/server";

export async function ActividadDetalle({ m, id }: { m: ModuloActividad; id: string }) {
  const tr = await getT();
  const cfg = CONFIG[m];
  const s = await requireModulo(m, permiso(m, "ver"));
  const hoy = hoyIso(s.zonaHoraria);
  const a = await withTenant(s.tenantId, (tx) => tx.actividad.findFirst({
    where: { id, tipo: cfg.tipo },
    include: { salidas: { where: { fecha: { gte: aDate(hoy) }, estado: { not: "CANCELADA" } }, orderBy: [{ fecha: "asc" }, { inicioMin: "asc" }], take: 15, include: { reservas: { select: { pax: true, estado: true } }, embarcacion: true } } },
  }));
  if (!a) notFound();
  const editar = puede(s.rol, permiso(m, "escribir"));
  const sub = [tr("{0} por persona", { 0: dinero(a.precioCentavos, s.moneda) }), `${a.duracionMin / 60} h`, tr("cupo {0}", { 0: a.cupo }), m === "buceo" && a.nivelMinimo ? tr(NIVELES_BUCEO[a.nivelMinimo]) : null, m === "buceo" && a.profundidadMaxM ? tr("hasta {0} m", { 0: a.profundidadMaxM }) : null].filter(Boolean).join(" · ");
  return (
    <>
      <PageHeader titulo={a.nombre} sub={sub}
        acciones={editar && <><BotonLink variante="suave" href={cfg.base}>← {tr(cfg.titulo)}</BotonLink><BotonLink href={`${cfg.base}/salidas/nueva?actividad=${a.id}`}>{tr("Programar salida")}</BotonLink></>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">{tr("Foto")}</h2>
          <FotoEmbarcacion embarcacionId={a.id} url={urlFoto(a.fotoRuta)} puedeEditar={editar}
            acciones={{ preparar: prepararFotoActividadAccion.bind(null, m), confirmar: confirmarFotoActividadAccion.bind(null, m), quitar: quitarFotoActividadAccion.bind(null, m) }} />
          <h2 className="mb-4 mt-6 font-semibold">{tr("Datos")}</h2>
          {editar ? (
            <>
              <Formulario accion={guardarActividadAccion.bind(null, m, a.id)}><CamposActividad v={a} buceo={m === "buceo"} /></Formulario>
              <div className="mt-4 flex items-center gap-3 border-t border-line pt-4 text-sm">
                {a.activa ? <Insignia tono="verde">{tr("Activa")}</Insignia> : <Insignia>{tr("Inactiva")}</Insignia>}
                <BotonAccion etiqueta={a.activa ? tr("Desactivar") : tr("Activar")} accion={alternarActividadAccion.bind(null, m, a.id, !a.activa)} confirmar={a.activa ? tr("Una actividad inactiva no permite programar salidas nuevas. ¿Desactivar?") : undefined} />
              </div>
            </>
          ) : <p className="text-sm text-muted">{tr("Solo lectura para tu rol.")}</p>}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">{tr("Próximas salidas")}</h2>
          {a.salidas.length === 0 ? <Vacio>{tr("Sin salidas programadas.")}</Vacio> : (
            <Tabla>
              <thead><tr><Th>{tr("Fecha")}</Th><Th>{tr("Hora")}</Th><Th>{tr("Lugares libres")}</Th><Th>{tr("Embarcación")}</Th></tr></thead>
              <tbody>
                {a.salidas.map((x) => (
                  <tr key={x.id} className="hover:bg-brand-soft/50">
                    <Td className="whitespace-nowrap"><Link href={`${cfg.base}/salidas/${x.id}`} className="font-medium text-brand">{aIso(x.fecha)}</Link></Td>
                    <Td>{minutosAHora(x.inicioMin)}</Td>
                    <Td>{lugaresLibres(x.cupo, x.reservas)}{tr(" de ")}{x.cupo}</Td>
                    <Td className="text-xs">{x.embarcacion?.nombre ?? "—"}</Td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
          )}
          {a.descripcion && <p className="mt-4 whitespace-pre-line text-sm text-muted">{a.descripcion}</p>}
          {a.puntoEncuentro && <p className="mt-2 text-sm"><span className="text-muted">{tr("Punto de encuentro:")}</span> {a.puntoEncuentro}</p>}
        </Card>
      </div>
    </>
  );
}
