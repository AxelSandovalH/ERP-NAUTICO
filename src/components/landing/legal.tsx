import { SelectorIdioma } from "@/components/selector-idioma";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { LogoMarca } from "@/components/logo";
import { CONTACTO } from "./contacto";
import { getT } from "@/lib/i18n/server";

const SOBRE_NAVY = { "--logo-bote": "#ffffff" } as CSSProperties;

/** Marco común de las páginas legales públicas. */
export async function PaginaLegal({ titulo, actualizado, children }: { titulo: string; actualizado: string; children: ReactNode }) {
  const tr = await getT();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-white/10 bg-navy" style={SOBRE_NAVY}>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label={tr("FleetNautic, inicio")}><LogoMarca className="h-auto w-24" titulo={tr("FleetNautic")} /></Link>
          <div className="flex items-center gap-4">
            <SelectorIdioma className="text-slate-200" />
            <Link href="/" className="text-sm text-slate-300 hover:text-white">{tr("Volver al inicio")}</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">{titulo}</h1>
        <p className="mt-1 text-sm text-muted">{tr("Última actualización: ")}{actualizado}</p>
        <div className="mt-8 space-y-6 text-sm leading-relaxed [&_h2]:mb-2 [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-brand [&_a]:underline">
          {children}
        </div>
        <p className="mt-10 border-t border-line pt-4 text-sm text-muted">{tr("Contacto: ")}<a className="text-brand underline" href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a> · <a className="text-brand underline" href={CONTACTO.tel}>{CONTACTO.telefonoVisible}</a>{tr(" (llamadas y WhatsApp)")}</p>
      </main>
    </div>
  );
}
