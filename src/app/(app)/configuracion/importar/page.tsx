import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSesion } from "@/lib/auth/session";
import { puede } from "@/modules/permisos";
import { PageHeader, Vacio } from "@/components/ui";
import { ImportarDatos } from "@/components/importar-datos";
import { ENTIDADES } from "@/lib/importar/plantillas";
import { importarAccion } from "./actions";

export const metadata = { title: "Importar datos · FleetNautic" };
// Cientos de filas se guardan una por una
export const maxDuration = 300;

export default async function Pagina() {
  const s = await requireSesion();
  if (!puede(s.rol, "usuarios:administrar")) redirect("/dashboard?aviso=sin-permiso");
  const permitidas = ENTIDADES.filter((e) => s.modulos.includes(e === "clientes" || e === "reservas" ? "reservas" : "flota"));
  return (
    <>
      <Link href="/configuracion" className="mb-3 inline-block text-sm text-muted hover:text-foreground">← Configuración</Link>
      <PageHeader titulo="Importar datos" sub="Carga en orden: clientes, embarcaciones, tarifas y reservas. Lo que ya existe se omite y nunca se sobrescribe." />
      {permitidas.length === 0 ? <Vacio>Activa los módulos de Flota o Reservas para importar datos.</Vacio>
        : <ImportarDatos accion={importarAccion} permitidas={[...permitidas]} conIngresos={s.modulos.includes("ingresos")} />}
    </>
  );
}
