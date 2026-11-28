import { withTenant } from "@/lib/db/tenant";
import { dinero } from "@/lib/fechas";
import { contextoReporte } from "@/lib/reportes/contexto";
import { reporteTransporte, type FilaRecurso } from "@/lib/reportes/secciones";
import { variacion } from "@/lib/reportes/agregar";
import { Card, Tabla, Td, Th, Vacio } from "@/components/ui";
import { ReportesMarco } from "@/components/reportes-marco";
import { Tile } from "@/components/graficas/tile";
import { GraficaMensual } from "@/components/graficas/grafica-mensual";
import { BarrasHorizontales } from "@/components/graficas/barras-horizontales";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Reporte de flota terrestre")} · FleetNautic` };
}
export const maxDuration = 120;

export default async function ReporteFlotaTerrestre({ searchParams }: { searchParams: Promise<{ rango?: string }> }) {
  const tr = await getT();
  const { s, id, periodo } = await contextoReporte(searchParams, "transporte");
  const t = await withTenant(s.tenantId, (tx) => reporteTransporte(tx, periodo), { timeoutMs: 60_000 });
  const m = s.moneda;
  const tabla = (titulo: string, filas: FilaRecurso[]) => (
    <div>
      <h2 className="mb-3 font-semibold">{titulo}</h2>
      {filas.length === 0 ? <Vacio>{tr("Sin traslados en este periodo.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{titulo.includes("unidad") ? tr("Unidad") : tr("Chofer")}</Th><Th>{tr("Traslados")}</Th><Th>{tr("Pasajeros")}</Th><Th>{tr("Ventas")}</Th><Th>{tr("Gastos")}</Th><Th>{tr("Resultado")}</Th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.clave}>
                <Td className="font-medium">{f.nombre}</Td><Td>{f.traslados}</Td><Td>{f.pax}</Td><Td>{dinero(f.ventas, m)}</Td><Td>{dinero(f.gastos, m)}</Td>
                <Td className={`font-semibold ${f.ventas - f.gastos < 0 ? "text-red-700 dark:text-red-300" : ""}`}>{dinero(f.ventas - f.gastos, m)}</Td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  );
  return (
    <ReportesMarco titulo={tr("Reporte de flota terrestre")} base="/reportes/flota-terrestre" id={id} periodo={periodo}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile etiqueta={tr("Traslados")} valor={String(t.traslados)} variacion={variacion(t.traslados, t.previos.traslados)} nota={tr("{0} pasajeros", { 0: t.pax })} />
        <Tile etiqueta={tr("Ventas de traslados")} valor={dinero(t.ventas, m)} variacion={variacion(t.ventas, t.previos.ventas)} nota={tr("Cobrado {0}", { 0: dinero(t.cobrado, m) })} />
        <Tile etiqueta={tr("Gastos de traslados")} valor={dinero(t.gastos, m)} subeEsBueno={false} nota={tr("Gasolina, casetas, transportistas")} />
        <Tile etiqueta={tr("Resultado")} valor={dinero(t.resultado, m)} nota={tr("Ventas − gastos ligados")} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">{tr("Ventas de traslados por mes")}</h2>
          <GraficaMensual titulo={tr("Ventas de traslados por mes")} meses={periodo.meses} moneda={m} series={[{ nombre: tr("Ventas"), valores: t.porMes, variable: "--serie-1" }]} />
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">{tr("Ventas por unidad")}</h2>
          <BarrasHorizontales moneda={m} items={t.porUnidad.map((f) => ({ etiqueta: f.nombre, centavos: f.ventas }))} />
        </Card>
      </div>
      {tabla(tr("Rendimiento por unidad"), t.porUnidad)}
      {tabla(tr("Rendimiento por chofer"), t.porChofer)}
    </ReportesMarco>
  );
}
