import { ActividadDetalle } from "@/components/actividades/paginas/actividad-detalle";

export const metadata = { title: "Actividades · FleetNautic" };

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActividadDetalle m="actividades" id={id} />;
}
