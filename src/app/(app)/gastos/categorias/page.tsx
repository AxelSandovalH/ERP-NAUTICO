import Link from "next/link";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { asegurarCategoriasBase } from "@/lib/finanzas/servicio";
import { Campo, Card, Input, Insignia, PageHeader, Select } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { alternarCategoriaAccion, colorCategoriaAccion, crearCategoriaAccion } from "../actions";
import { colorDeCategoria } from "@/lib/finanzas/colores";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Categorías")} · FleetNautic` };
}

export default async function CategoriasPage() {
  const tr = await getT();
  const s = await requireModulo("gastos", "gastos:administrar");
  const cats = await withTenant(s.tenantId, async (tx) => { await asegurarCategoriasBase(tx, s.tenantId); return tx.categoria.findMany({ orderBy: [{ tipo: "asc" }, { orden: "asc" }] }); });
  const grupo = (tipo: "GASTO" | "INGRESO") => cats.filter((c) => c.tipo === tipo);
  return (
    <>
      <Link href="/gastos" className="mb-3 inline-block text-sm text-muted hover:text-foreground">{tr("← Gastos")}</Link>
      <PageHeader titulo={tr("Categorías")} sub={tr("Para clasificar gastos e ingresos")} />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="grid gap-6 sm:grid-cols-2">
          {(["GASTO", "INGRESO"] as const).map((tipo) => (
            <Card key={tipo}>
              <h2 className="mb-3 font-semibold">{tipo === "GASTO" ? tr("De gastos") : tr("De ingresos")}</h2>
              <ul className="divide-y divide-line text-sm">
                {grupo(tipo).map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                    <span className={`flex items-center gap-2 ${c.activa ? "" : "text-muted line-through"}`}>
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorDeCategoria(c.nombre, c.color) }} />
                      {c.nombre} {c.clave && <Insignia tono="azul">{tr("sistema")}</Insignia>}
                    </span>
                    <Formulario accion={colorCategoriaAccion.bind(null, c.id)} enviar={tr("Color")} className="ml-auto flex items-center gap-1.5">
                      <input type="color" name="color" defaultValue={colorDeCategoria(c.nombre, c.color)} aria-label={tr("Color de {0}", { 0: c.nombre })} className="h-7 w-9 cursor-pointer rounded border border-line bg-transparent p-0.5" />
                    </Formulario>
                    {!c.clave && <BotonAccion etiqueta={c.activa ? tr("Ocultar") : tr("Mostrar")} accion={alternarCategoriaAccion.bind(null, c.id)} />}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
        <Card>
          <h2 className="mb-4 font-semibold">{tr("Nueva categoría")}</h2>
          <Formulario accion={crearCategoriaAccion} enviar={tr("Agregar")} className="space-y-3">
            <Campo etiqueta={tr("Tipo")}><Select name="tipo" defaultValue="GASTO"><option value="GASTO">{tr("De gastos")}</option><option value="INGRESO">{tr("De ingresos")}</option></Select></Campo>
            <Campo etiqueta={tr("Nombre")}><Input name="nombre" required /></Campo>
          </Formulario>
          <p className="mt-3 text-xs text-muted">{tr("Las de «sistema» (nómina, comisiones, reservas) las usan las conexiones automáticas y no se pueden ocultar.")}</p>
        </Card>
      </div>
    </>
  );
}
