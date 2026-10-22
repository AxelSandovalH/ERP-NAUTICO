import { requireModulo } from "@/lib/auth/session";
import { CONFIG, permiso, type ModuloActividad } from "@/lib/actividades/modulos";
import { Card, PageHeader } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { CamposActividad } from "../form-actividad";
import { guardarActividadAccion } from "@/app/(app)/actividades/actions";

export async function ActividadNueva({ m }: { m: ModuloActividad }) {
  const cfg = CONFIG[m];
  await requireModulo(m, permiso(m, "escribir"));
  return (
    <>
      <PageHeader titulo={cfg.nueva} sub="Una experiencia que vendes por persona" />
      <Card>
        <Formulario accion={guardarActividadAccion.bind(null, m, null)} enviar="Crear"><CamposActividad buceo={m === "buceo"} /></Formulario>
        <p className="mt-3 text-xs text-muted">La foto se sube después de crearla.</p>
      </Card>
    </>
  );
}
