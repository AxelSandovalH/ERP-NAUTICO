import { requireModulo } from "@/lib/auth/session";
import { puede } from "@/modules/permisos";
import { Card, PageHeader } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { CamposCliente } from "@/components/form-cliente";
import { guardarCliente } from "../../reservas/actions";
import { getT } from "@/lib/i18n/server";

export default async function NuevoClientePage() {
  const tr = await getT();
  const s = await requireModulo("reservas", "reservas:escribir");
  return (
    <>
      <PageHeader titulo={tr("Nuevo cliente")} />
      <Card className="max-w-2xl"><Formulario accion={guardarCliente.bind(null, null)} enviar={tr("Crear cliente")}><CamposCliente conFiscal={s.modulos.includes("facturacion") && puede(s.rol, "facturacion:ver")} /></Formulario></Card>
    </>
  );
}
