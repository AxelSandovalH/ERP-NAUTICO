import { SalidaDetalle } from "@/components/actividades/paginas/salida-detalle";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Salida · Actividades")} · FleetNautic` };
}

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SalidaDetalle m="actividades" id={id} />;
}
