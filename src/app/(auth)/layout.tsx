import Link from "next/link";
import type { CSSProperties } from "react";
import { LogoMarca } from "@/components/logo";
import { VideoFondo } from "@/components/landing/video-fondo";

// Sobre el fondo navy el bote del logo pasa a blanco (la ola ya es azul pato)
const SOBRE_NAVY = { "--logo-bote": "#ffffff" } as CSSProperties;

/** Acceso: en pantallas grandes el mar a la izquierda y el formulario a la derecha; en el celular solo el formulario. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-navy lg:grid-cols-[1.25fr_1fr]">
      <aside className="relative hidden lg:block">
        <VideoFondo conControl className="absolute inset-0" src="/media/v2/barco.mp4" poster="/media/v2/barco.jpg" alt="Yate de pesca navegando visto desde el aire" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/85 via-transparent to-navy/30" />
        <p className="absolute bottom-10 left-10 right-24 text-3xl font-semibold leading-tight tracking-tight text-white">Del muelle al reporte, <span className="text-pato">en un solo sistema.</span></p>
      </aside>
      <main className="grid place-items-center bg-[radial-gradient(60%_50%_at_50%_0%,rgba(0,183,189,0.22),transparent)] px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center" style={SOBRE_NAVY}>
            <Link href="/" aria-label="FleetNautic, inicio" className="inline-block"><LogoMarca className="mx-auto h-auto w-44" titulo="FleetNautic" /></Link>
            <p className="mt-3 text-sm tracking-wide text-slate-300">La operación de tu flota, en orden</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
