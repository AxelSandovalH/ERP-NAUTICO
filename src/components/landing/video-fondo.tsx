"use client";
import { useEffect, useRef, useState } from "react";

type Props = {
  src: string; poster: string;
  /** Versión vertical para pantallas angostas */
  movil?: { src: string; poster: string };
  alt?: string; className?: string; prioridad?: boolean;
};

/** Video de fondo: primero se ve la foto; el video solo se descarga cuando entra en pantalla, se pausa al salir
 *  y no se carga si la persona pidió menos movimiento o ahorrar datos. */
export function VideoFondo({ src, poster, movil, alt = "", className = "", prioridad }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const ahorro = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (ahorro || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fuente = movil && window.matchMedia("(max-width: 767px)").matches ? movil.src : src;
    let visible = false;
    const reproducir = () => { if (visible && v.paused) v.play().catch(() => {}); };
    // Con el modo de bajo consumo (iPhone) el video no puede arrancar solo: se intenta otra vez al primer toque
    const toques = ["touchend", "click"] as const;
    toques.forEach((t) => document.addEventListener(t, reproducir, { passive: true }));
    const o = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) { v.pause(); return; }
      if (!v.getAttribute("src")) v.src = fuente;
      reproducir();
    }, { rootMargin: "150px" });
    o.observe(v);
    return () => { o.disconnect(); toques.forEach((t) => document.removeEventListener(t, reproducir)); };
  }, [src, movil]);

  return (
    <div className={`overflow-hidden bg-navy ${className}`}>
      <picture>
        {movil && <source media="(max-width: 767px)" srcSet={movil.poster} />}
        <img src={poster} alt={alt} fetchPriority={prioridad ? "high" : undefined} loading={prioridad ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      <video ref={ref} muted loop playsInline preload="none" aria-hidden onPlaying={() => setListo(true)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${listo ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
