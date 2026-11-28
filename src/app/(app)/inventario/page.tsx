import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { dinero } from "@/lib/fechas";
import { cantidadTexto } from "@/lib/inventario/cantidades";
import { asegurarUbicaciones, resumenInventario } from "@/lib/inventario/servicio";
import { Insignia, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { Tile } from "@/components/graficas/tile";
import { SubnavInventario } from "@/components/inventario/subnav";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Inventario")} · FleetNautic` };
}

export default async function InventarioPage() {
  const tr = await getT();
  const s = await requireModulo("inventario", "inventario:ver");
  const { resumen, ubicaciones } = await withTenant(s.tenantId, async (tx) => {
    await asegurarUbicaciones(tx, s.tenantId);
    return { resumen: await resumenInventario(tx), ubicaciones: await tx.ubicacion.findMany({ select: { id: true, nombre: true } }) };
  });
  const nombreUb = new Map(ubicaciones.map((u) => [u.id, u.nombre]));
  const activos = resumen.articulos.filter((a) => a.activo);
  const bajos = activos.filter((a) => a.reabastecer);

  return (
    <>
      <PageHeader titulo={tr("Inventario")} sub={tr("Existencias de tus insumos por almacén y embarcación")} />
      <SubnavInventario activo="/inventario" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Tile etiqueta={tr("Valor del inventario")} valor={dinero(resumen.valorTotalCentavos, s.moneda)} nota={tr("Existencia × costo promedio de compra")} />
        <Tile etiqueta={tr("Artículos")} valor={String(activos.length)} />
        <Tile etiqueta={tr("Por reabastecer")} valor={String(bajos.length)} nota={bajos.length ? bajos.slice(0, 3).map((a) => a.nombre).join(", ") + (bajos.length > 3 ? "…" : "") : tr("Todo por encima de su mínimo")} />
      </div>
      {resumen.articulos.length === 0 ? <Vacio>{tr("Aún no tienes artículos. Créalos en «Artículos y ubicaciones» y registra tu inventario inicial como una compra sin cuenta.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Artículo")}</Th><Th>{tr("Existencia")}</Th><Th>{tr("Mínimo")}</Th><Th>{tr("Dónde está")}</Th><Th>{tr("Costo prom.")}</Th><Th>{tr("Valor")}</Th></tr></thead>
          <tbody>
            {resumen.articulos.map((a) => (
              <tr key={a.id} className={a.activo ? "" : "opacity-60"}>
                <Td className="font-medium">{a.nombre}{a.categoria && <span className="block text-xs font-normal text-muted">{a.categoria}</span>}{!a.activo && <> <Insignia>{tr("Inactivo")}</Insignia></>}</Td>
                <Td className="whitespace-nowrap">
                  <span className={a.reabastecer ? "font-semibold text-red-700 dark:text-red-300" : ""}>{cantidadTexto(a.totalMilli)} {a.unidad}</span>
                  {a.reabastecer && <span className="ml-2"><Insignia tono="rojo">{tr("Reabastecer")}</Insignia></span>}
                </Td>
                <Td className="whitespace-nowrap text-muted">{a.minimoMilli > 0 ? `${cantidadTexto(a.minimoMilli)} ${a.unidad}` : "—"}</Td>
                <Td className="text-xs text-muted">{a.porUbicacion.size === 0 ? "—" : [...a.porUbicacion].map(([id, q]) => `${nombreUb.get(id) ?? "—"}: ${cantidadTexto(q)}`).join(" · ")}</Td>
                <Td className="whitespace-nowrap">{a.costoPromedioCentavos ? dinero(a.costoPromedioCentavos, s.moneda) : "—"}</Td>
                <Td className="whitespace-nowrap">{dinero(a.valorCentavos, s.moneda)}</Td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
