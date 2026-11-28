import { ActividadDetalle } from "@/components/actividades/paginas/actividad-detalle";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Actividades")} · FleetNautic` };
}

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActividadDetalle m="actividades" id={id} />;
}
