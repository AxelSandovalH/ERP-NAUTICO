import Link from "next/link";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { BotonLink, PageHeader, Tabla, Td, Th, Vacio } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Clientes")} · FleetNautic` };
}

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const tr = await getT();
  const { q } = await searchParams;
  const s = await requireModulo("reservas");
  const term = q?.trim();
  const clientes = await withTenant(s.tenantId, (tx) =>
    tx.cliente.findMany({
      where: term ? { OR: [{ nombre: { contains: term, mode: "insensitive" } }, { email: { contains: term, mode: "insensitive" } }, { telefono: { contains: term } }] } : {},
      orderBy: { nombre: "asc" }, take: 200, include: { _count: { select: { reservas: true } } },
    }));
  return (
    <>
      <PageHeader titulo={tr("Clientes")} sub={tr("{0} resultados", { 0: clientes.length })}
        acciones={puede(s.rol, "reservas:escribir") && <BotonLink href="/clientes/nuevo">{tr("Nuevo cliente")}</BotonLink>} />
      <form className="mb-4"><input name="q" defaultValue={term} placeholder={tr("Buscar por nombre, correo o teléfono")} className="w-full max-w-md rounded-lg border border-line bg-surface px-3 py-2 text-sm" /></form>
      {clientes.length === 0 ? <Vacio>{tr("Sin clientes.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Nombre")}</Th><Th>{tr("Teléfono")}</Th><Th>{tr("Correo")}</Th><Th>{tr("Reservas")}</Th></tr></thead>
          <tbody>
            {clientes.map((c) => (
              <tr key={c.id}>
                <Td><Link href={`/clientes/${c.id}`} className="font-medium text-brand">{c.nombre}</Link></Td>
                <Td>{c.telefono ?? "—"}</Td><Td>{c.email ?? "—"}</Td><Td>{c._count.reservas}</Td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
