"use client";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { Menu } from "lucide-react";
import { LogoMarca } from "@/components/logo";
import { SelectorIdioma } from "@/components/selector-idioma";
import { useT } from "@/lib/i18n/client";

// Sobre el fondo navy el bote del logo pasa a blanco (la ola ya es azul pato)
const SOBRE_NAVY = { "--logo-bote": "#ffffff" } as CSSProperties;
const SECCIONES = [["#producto", "Producto"], ["#modulos", "Módulos"], ["#sitio-web", "Sitio web"], ["#planes", "Planes"], ["#preguntas", "Preguntas"]];

/** Barra superior: transparente sobre la portada y sólida en cuanto se baja. */
export function Encabezado({ demo }: { demo: string }) {
  const tr = useT();
  const [abajo, setAbajo] = useState(false);
  useEffect(() => {
    const f = () => setAbajo(window.scrollY > 24);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <header style={SOBRE_NAVY} className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${abajo ? "border-b border-white/10 bg-navy/90 backdrop-blur-md" : "bg-gradient-to-b from-navy/70 to-transparent"}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 md:px-10">
        <Link href="/" aria-label={tr("FleetNautic, inicio")}><LogoMarca className="h-auto w-24 md:w-28" titulo={tr("FleetNautic")} /></Link>
        <nav aria-label={tr("Secciones")} className="hidden items-center gap-8 text-sm text-white/80 lg:flex">
          {SECCIONES.map(([h, t]) => <a key={h} href={h} className="hover:text-white">{tr(t)}</a>)}
        </nav>
        <div className="hidden items-center gap-5 lg:flex">
          <SelectorIdioma className="text-white" />
          <Link href="/login" className="text-sm font-medium text-white/90 hover:text-white">{tr("Iniciar sesión")}</Link>
          <a data-demo href={demo} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-navy transition-colors hover:bg-pato">{tr("Agenda una demostración")}</a>
        </div>
        <div className="flex items-center gap-3 lg:hidden">
        <SelectorIdioma className="text-white" />
        <details className="relative">
          <summary aria-label={tr("Abrir menú")} className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-white/30 text-white [&::-webkit-details-marker]:hidden"><Menu className="h-5 w-5" /></summary>
          <div className="absolute right-0 top-12 w-64 rounded-2xl border border-white/10 bg-navy p-3 shadow-2xl" onClick={(e) => e.currentTarget.closest("details")?.removeAttribute("open")}>
            {SECCIONES.map(([h, t]) => <a key={h} href={h} className="block rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10">{tr(t)}</a>)}
            <Link href="/login" className="block rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-white/10">{tr("Iniciar sesión")}</Link>
            <a data-demo href={demo} target="_blank" rel="noopener noreferrer" className="mt-2 block rounded-full bg-pato px-4 py-2.5 text-center text-sm font-semibold text-navy">{tr("Agenda una demostración")}</a>
          </div>
        </details>
        </div>
      </div>
    </header>
  );
}
