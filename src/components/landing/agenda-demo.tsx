"use client";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { CONTACTO } from "./contacto";
import { useT } from "@/lib/i18n/client";

/** Agenda de demostraciones (QuickTurno) en una ventana sobre la página. Los botones son enlaces normales marcados con
 *  `data-demo`: sin JavaScript, o al abrir en otra pestaña, llevan directo a la agenda. */
export function AgendaDemo() {
  const tr = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [abierta, setAbierta] = useState(false);

  useEffect(() => {
    function alPulsar(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target as Element).closest?.("a[data-demo]")) return;
      e.preventDefault();
      setAbierta(true);
      ref.current?.showModal();
    }
    document.addEventListener("click", alPulsar);
    return () => document.removeEventListener("click", alPulsar);
  }, []);

  // Con la ventana abierta, la página de atrás no se desplaza
  useEffect(() => {
    if (!abierta) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = antes; };
  }, [abierta]);

  return (
    <dialog ref={ref} aria-label={tr("Agenda una demostración")} onClose={(e) => setAbierta(e.currentTarget.open)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="m-auto h-[min(760px,calc(100dvh-2rem))] max-h-none w-[min(560px,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-white/10 bg-[#0c0c0c] p-0 text-white shadow-2xl backdrop:bg-navy/80">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pl-5 pr-2">
          <p className="text-sm font-semibold">{tr("Agenda una demostración")}</p>
          <div className="flex items-center">
            <a href={CONTACTO.demo} target="_blank" rel="noopener noreferrer" aria-label={tr("Abrir la agenda en otra pestaña")} className="flex h-10 w-10 items-center justify-center text-slate-400 hover:text-white"><ExternalLink className="h-4 w-4" /></a>
            <button type="button" autoFocus onClick={() => ref.current?.close()} aria-label={tr("Cerrar")} className="flex h-10 w-10 cursor-pointer items-center justify-center text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
          </div>
        </div>
        {/* La agenda solo se carga cuando se pide */}
        {abierta && <iframe src={CONTACTO.demo} title={tr("Agenda de demostraciones")} className="w-full flex-1 border-0" />}
      </div>
    </dialog>
  );
}
