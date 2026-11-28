import { Salidas } from "@/components/actividades/paginas/salidas";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Salidas · Actividades")} · FleetNautic` };
}

export default async function Pagina({ searchParams }: { searchParams: Promise<{ actividad?: string }> }) {
  const q = await searchParams;
  return <Salidas m="actividades" actividad={q.actividad} />;
}
