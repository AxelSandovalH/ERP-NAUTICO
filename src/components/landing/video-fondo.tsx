"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Props = {
  src: string; poster: string;
  /** Versión vertical para pantallas angostas */
  movil?: { src: string; poster: string };
  alt?: string; className?: string; prioridad?: boolean; conControl?: boolean;
};

/** Video de fondo: primero se ve la foto; el video solo se descarga cuando entra en pantalla, se pausa al salir
 *  y no se carga si la persona pidió menos movimiento o ahorrar datos. */
export function VideoFondo({ src, poster, movil, alt = "", className = "", prioridad, conControl }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [listo, setListo] = useState(false);
  const [pausado, setPausado] = useState(false);
  const pausadoRef = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const ahorro = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (ahorro || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fuente = movil && window.matchMedia("(max-width: 767px)").matches ? movil.src : src;
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { v.pause(); return; }
      if (!v.getAttribute("src")) v.src = fuente;
      if (!pausadoRef.current) v.play().catch(() => {});
    }, { rootMargin: "150px" });
    o.observe(v);
    return () => o.disconnect();
  }, [src, movil]);

  function alternar() {
    const v = ref.current;
    if (!v) return;
    pausadoRef.current = !pausadoRef.current;
    setPausado(pausadoRef.current);
    if (pausadoRef.current) v.pause(); else v.play().catch(() => {});
  }

  return (
    <div className={`overflow-hidden bg-navy ${className}`}>
      <picture>
        {movil && <source media="(max-width: 767px)" srcSet={movil.poster} />}
        <img src={poster} alt={alt} fetchPriority={prioridad ? "high" : undefined} loading={prioridad ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      <video ref={ref} muted loop playsInline preload="none" aria-hidden onPlaying={() => setListo(true)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${listo ? "opacity-100" : "opacity-0"}`} />
      {conControl && listo && (
        <button type="button" onClick={alternar} aria-label={pausado ? "Reproducir video" : "Pausar video"} className="absolute right-5 top-24 z-20 md:bottom-24 md:right-6 md:top-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-navy/40 text-white backdrop-blur hover:bg-navy/70">
          {pausado ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
