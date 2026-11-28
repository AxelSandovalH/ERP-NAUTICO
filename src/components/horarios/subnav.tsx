import Link from "next/link";
import { getT } from "@/lib/i18n/server";

const TABS = [
  { href: "/horarios", etiqueta: "Semana" },
  { href: "/horarios/turnos", etiqueta: "Turnos" },
  { href: "/horarios/equipo", etiqueta: "Equipo" },
] as const;

export async function SubnavHorarios({ activo }: { activo: (typeof TABS)[number]["href"] }) {
  const tr = await getT();
  return (
    <nav aria-label={tr("Horarios")} className="mb-5 flex gap-2 text-sm">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === activo ? "page" : undefined} className={`rounded-full border px-3 py-1 ${t.href === activo ? "border-brand bg-brand-soft font-medium" : "border-line hover:bg-brand-soft/50"}`}>{tr(t.etiqueta)}</Link>
      ))}
    </nav>
  );
}
