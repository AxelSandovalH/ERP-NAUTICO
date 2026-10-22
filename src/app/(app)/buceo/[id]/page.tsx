import { ActividadDetalle } from "@/components/actividades/paginas/actividad-detalle";

export const metadata = { title: "Buceo · FleetNautic" };

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActividadDetalle m="buceo" id={id} />;
}
