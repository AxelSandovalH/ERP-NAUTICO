import { requireModulo } from "@/lib/auth/session";
import { Card, PageHeader } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { CamposEmbarcacion } from "@/components/form-embarcacion";
import { crearEmbarcacion } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Nueva embarcación")} · FleetNautic` };
}

export default async function NuevaEmbarcacionPage() {
  const tr = await getT();
  await requireModulo("flota", "flota:escribir");
  return (
    <>
      <PageHeader titulo={tr("Nueva embarcación")} />
      <Card className="max-w-2xl">
        <Formulario accion={crearEmbarcacion} enviar={tr("Crear embarcación")}><CamposEmbarcacion /></Formulario>
      </Card>
    </>
  );
}
