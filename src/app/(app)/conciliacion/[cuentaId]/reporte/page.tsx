import Link from "next/link";
import { notFound } from "next/navigation";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { dinero } from "@/lib/fechas";
import { datosDeReporte } from "@/lib/conciliacion/datos-reporte";
import { BotonLink, Card, Insignia, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

export const maxDuration = 120;

export default async function ReportePage({ params, searchParams }: { params: Promise<{ cuentaId: string }>; searchParams: Promise<{ mes?: string; saldo?: string }> }) {
  const tr = await getT();
  const { cuentaId } = await params;
  const q = await searchParams;
  const s = await requireModulo("conciliacion", "conciliacion:administrar");
  const d = await withTenant(s.tenantId, (tx) => datosDeReporte(tx, cuentaId, q.mes ?? "", q.saldo));
  if (!d) notFound();
  const volver = `/conciliacion/${cuentaId}?ver=cierres&mes=${q.mes ?? ""}`;
  if (!d.cuadre || !("soloBanco" in d)) return <><Link href={volver} className="text-sm text-muted">{tr("← Cierres")}</Link><Vacio>{tr("Para ver el reporte de ")}{q.mes}{tr(" indica el saldo del banco desde la pantalla de cierres.")}</Vacio></>;
  const m = d.cuenta.moneda, c = d.cuadre;
  return (
    <>
      <Link href={volver} className="mb-3 inline-block text-sm text-muted hover:text-foreground">{tr("← Cierres")}</Link>
      <PageHeader titulo={tr("Diferencias · {0}", { 0: d.cuenta.nombre })} sub={`${q.mes}${d.cierre ? tr(" · mes cerrado") : tr(" · mes abierto")}`} acciones={<BotonLink href={`/conciliacion/${cuentaId}/exportar?mes=${q.mes}&saldo=${c.saldoBancoCentavos / 100}`} variante="suave">{tr("Descargar CSV")}</BotonLink>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Card><p className="text-sm text-muted">{tr("Banco")}</p><p className="mt-1 text-xl font-semibold">{dinero(c.saldoBancoCentavos, m)}</p></Card>
        <Card><p className="text-sm text-muted">{tr("Sistema")}</p><p className="mt-1 text-xl font-semibold">{dinero(c.saldoSistemaCentavos, m)}</p></Card>
        <Card><p className="text-sm text-muted">{tr("Diferencia")}</p><p className="mt-1 text-xl font-semibold">{dinero(c.diferencia, m)}</p></Card>
        <Card><p className="text-sm text-muted">{tr("Sin explicar")}</p><p className="mt-1 text-xl font-semibold">{c.sinExplicar === 0 ? <Insignia tono="verde">{tr("Cuadra")}</Insignia> : dinero(c.sinExplicar, m)}</p></Card>
      </div>
      <h2 className="mb-2 font-semibold">{tr("Solo en el banco (")}{d.soloBanco.length})</h2>
      {d.soloBanco.length === 0 ? <Vacio>{tr("Todo lo del banco está conciliado.")}</Vacio> : (
        <Tabla><thead><tr><Th>{tr("Fecha")}</Th><Th>{tr("Descripción")}</Th><Th>{tr("Importe")}</Th><Th>{tr("Estado")}</Th></tr></thead>
          <tbody>{d.soloBanco.map((l, i) => <tr key={i}><Td>{l.fecha}</Td><Td>{l.descripcion}</Td><Td>{dinero(l.montoCentavos, m)}</Td><Td>{tr(l.estado)}</Td></tr>)}</tbody></Tabla>
      )}
      <h2 className="mb-2 mt-8 font-semibold">{tr("Solo en el sistema (")}{c.soloSistema.length})</h2>
      {c.soloSistema.length === 0 ? <Vacio>{tr("Todo lo del sistema aparece en el banco.")}</Vacio> : (
        <Tabla><thead><tr><Th>{tr("Fecha")}</Th><Th>{tr("Concepto")}</Th><Th>{tr("Importe")}</Th></tr></thead>
          <tbody>{c.soloSistema.map((x) => <tr key={x.clave}><Td>{x.fecha}</Td><Td>{x.texto}</Td><Td>{dinero(x.montoCentavos, m)}</Td></tr>)}</tbody></Tabla>
      )}
    </>
  );
}
