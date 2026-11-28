import Link from "next/link";
import { Clock, MapPin, Users } from "lucide-react";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { aDate, aIso, dinero, hoyIso } from "@/lib/fechas";
import { puede } from "@/modules/permisos";
import { urlFoto } from "@/lib/storage/reglas";
import { lugaresLibres } from "@/lib/actividades/reglas";
import { CONFIG, permiso, type ModuloActividad } from "@/lib/actividades/modulos";
import { NIVELES_BUCEO } from "@/lib/buceo/reglas";
import { minutosAHora } from "@/lib/reservas/disponibilidad";
import { BotonLink, Card, Insignia, PageHeader, Vacio } from "@/components/ui";
import { getT } from "@/lib/i18n/server";
import type { Traductor } from "@/lib/i18n/traducir";

const libres = (s: { cupo: number; reservas: { pax: number; estado: string }[] }, tr: Traductor) => {
  const n = lugaresLibres(s.cupo, s.reservas as Parameters<typeof lugaresLibres>[1]);
  return `${n} ${tr(n === 1 ? "lugar libre" : "lugares libres")}`;
};

export async function Catalogo({ m }: { m: ModuloActividad }) {
  const tr = await getT();
  const cfg = CONFIG[m];
  const s = await requireModulo(m, permiso(m, "ver"));
  const hoy = hoyIso(s.zonaHoraria);
  const lista = await withTenant(s.tenantId, async (tx) => {
    const acts = await tx.actividad.findMany({ where: { tipo: cfg.tipo }, orderBy: [{ activa: "desc" }, { nombre: "asc" }] });
    const proximas = await tx.salidaActividad.findMany({
      where: { actividad: { tipo: cfg.tipo }, fecha: { gte: aDate(hoy) }, estado: "PROGRAMADA" }, orderBy: [{ fecha: "asc" }, { inicioMin: "asc" }], include: { reservas: { select: { pax: true, estado: true } } },
    });
    return acts.map((a) => ({ ...a, siguiente: proximas.find((x) => x.actividadId === a.id) ?? null, n: proximas.filter((x) => x.actividadId === a.id).length }));
  });
  const editar = puede(s.rol, permiso(m, "escribir"));
  const ajustada = lista.length <= 4;
  return (
    // Con pocas actividades la cuadrícula ocupa el alto de la pantalla (como Flota)
    <div className={`flex flex-col ${ajustada ? "md:h-[calc(100dvh-3.75rem)]" : ""}`}>
      <PageHeader titulo={tr(cfg.titulo)} sub={`${lista.length} ${tr(lista.length === 1 ? cfg.singular : cfg.plural)}`} acciones={editar && <BotonLink href={`${cfg.base}/nueva`}>{tr(cfg.nueva)}</BotonLink>} />
      {lista.length === 0 ? <Vacio>{tr("Aún no tienes ")}{tr(cfg.plural)}. {editar && tr("Crea la primera para empezar a programar salidas.")}</Vacio> : (
        <div className={`grid min-h-0 grid-cols-1 gap-4 md:grid-cols-2 ${ajustada ? "md:flex-1 md:grid-rows-2" : ""}`}>
          {lista.map((a) => (
            <Link key={a.id} href={`${cfg.base}/${a.id}`} className="group block min-h-0">
              <Card className={`flex h-full min-h-0 flex-col overflow-hidden !p-0 transition hover:border-brand hover:shadow-lg ${a.activa ? "" : "opacity-60"}`}>
                {/* Foto a sangre con degradado: el nombre y el precio van encima, legibles sobre cualquier imagen */}
                <div className={`relative aspect-[16/9] w-full overflow-hidden ${ajustada ? "md:aspect-auto md:h-0 md:min-h-0 md:flex-1" : ""}`} style={a.fotoRuta ? undefined : { background: `linear-gradient(135deg, ${a.color}, ${a.color}99)` }}>
                  {a.fotoRuta && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={urlFoto(a.fotoRuta)!} alt={a.nombre} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  {!a.activa && <span className="absolute left-3 top-3"><Insignia>{tr("Inactiva")}</Insignia></span>}
                  <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-sm font-semibold text-slate-900 shadow-sm backdrop-blur">
                    {dinero(a.precioCentavos, s.moneda)} <span className="text-[10px] font-normal text-slate-600">{tr("/ persona")}</span>
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <h2 className="flex items-center gap-2 text-lg font-semibold leading-tight drop-shadow"><span className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/70" style={{ background: a.color }} />{a.nombre}</h2>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90">
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{a.duracionMin / 60}{tr(" h")}</span>
                      <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{tr("cupo ")}{a.cupo}</span>
                      {a.puntoEncuentro && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{a.puntoEncuentro}</span>}
                      {m === "buceo" && a.nivelMinimo && <span>{tr(NIVELES_BUCEO[a.nivelMinimo])}{a.profundidadMaxM ? tr(" · hasta {0} m", { 0: a.profundidadMaxM }) : ""}</span>}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs text-muted">
                  {a.siguiente ? (
                    <>
                      <span>{tr("Próxima: ")}<span className="font-medium text-foreground">{aIso(a.siguiente.fecha)} · {minutosAHora(a.siguiente.inicioMin)}</span></span>
                      <span className="whitespace-nowrap">{libres(a.siguiente, tr)} · {a.n} {tr(a.n === 1 ? "programada" : "programadas")}</span>
                    </>
                  ) : <span>{tr("Sin salidas programadas")}</span>}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
