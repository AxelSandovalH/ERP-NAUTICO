import { Catalogo } from "@/components/actividades/paginas/catalogo";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Actividades")} · FleetNautic` };
}

export default function Pagina() { return <Catalogo m="actividades" />; }
