import { SalidaNueva } from "@/components/actividades/paginas/salida-nueva";

export const metadata = { title: "Programar salida · Buceo · FleetNautic" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ actividad?: string; fecha?: string }> }) {
  const q = await searchParams;
  return <SalidaNueva m="buceo" actividad={q.actividad} fecha={q.fecha} />;
}
