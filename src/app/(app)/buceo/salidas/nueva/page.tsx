import { SalidaNueva } from "@/components/actividades/paginas/salida-nueva";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Programar salida · Buceo")} · FleetNautic` };
}

export default async function Pagina({ searchParams }: { searchParams: Promise<{ actividad?: string; fecha?: string }> }) {
  const q = await searchParams;
  return <SalidaNueva m="buceo" actividad={q.actividad} fecha={q.fecha} />;
}
