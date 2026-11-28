import { ActividadNueva } from "@/components/actividades/paginas/actividad-nueva";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Pesca · Nueva")} · FleetNautic` };
}

export default function Pagina() { return <ActividadNueva m="pesca" />; }
