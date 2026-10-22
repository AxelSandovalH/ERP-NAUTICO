import { Salidas } from "@/components/actividades/paginas/salidas";

export const metadata = { title: "Salidas · Pesca · FleetNautic" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ actividad?: string }> }) {
  const q = await searchParams;
  return <Salidas m="pesca" actividad={q.actividad} />;
}
