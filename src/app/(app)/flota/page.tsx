import Link from "next/link";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { BotonLink, Card, Insignia, PageHeader, Vacio } from "@/components/ui";
import { FotoAjustada } from "@/components/foto-ajustada";
import { urlFoto } from "@/lib/storage/reglas";
import { ESTADOS_EMBARCACION, TIPOS_EMBARCACION } from "@/lib/etiquetas";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Flota")} · FleetNautic` };
}

export default async function FlotaPage() {
  const tr = await getT();
  const s = await requireModulo("flota");
  const flota = await withTenant(s.tenantId, (tx) =>
    tx.embarcacion.findMany({ orderBy: { nombre: "asc" }, include: { _count: { select: { tarifas: true } } } }));
  return (
    <div>
      <PageHeader titulo={tr("Flota")} sub={tr("{0} embarcaciones", { 0: flota.length })}
        acciones={puede(s.rol, "flota:escribir") && <BotonLink href="/flota/nueva">{tr("Nueva embarcación")}</BotonLink>} />
      {flota.length === 0 ? <Vacio>{tr("Aún no registras embarcaciones.")}</Vacio> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {flota.map((e) => (
            <Link key={e.id} href={`/flota/${e.id}`} className="block">
              <Card className="flex h-full flex-col overflow-hidden transition hover:border-brand">
                {e.fotoRuta && (
                  <FotoAjustada src={urlFoto(e.fotoRuta)!} alt={e.nombre} className="-mx-5 -mt-5 mb-3 aspect-[3/2] w-[calc(100%+2.5rem)]" />
                )}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: e.color }} />
                    <h2 className="font-semibold">{e.nombre}</h2>
                  </div>
                  <Insignia tono={e.estado === "ACTIVA" ? "verde" : e.estado === "MANTENIMIENTO" ? "ambar" : "gris"}>
                    {tr(ESTADOS_EMBARCACION[e.estado])}
                  </Insignia>
                </div>
                <p className="mt-2 text-sm text-muted">
                  {tr(TIPOS_EMBARCACION[e.tipo])}{tr(" · hasta ")}{e.capacidad} pax{e.esloraPies ? ` · ${e.esloraPies} ft` : ""}
                </p>
                <p className="mt-1 text-xs text-muted">{e._count.tarifas}{tr(" tarifas")}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
