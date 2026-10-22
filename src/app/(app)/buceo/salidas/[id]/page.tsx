import { SalidaDetalle } from "@/components/actividades/paginas/salida-detalle";

export const metadata = { title: "Salida · Buceo · FleetNautic" };

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SalidaDetalle m="buceo" id={id} />;
}
