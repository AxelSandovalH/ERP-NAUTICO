"use client";
import { useEffect, useRef } from "react";

const TOMAS = [
  { clip: "salida", alt: "Embarcaciones de pesca saliendo al amanecer", pie: "La salida" },
  { clip: "proa", alt: "Yate de pesca navegando frente a la costa", pie: "En ruta" },
  { clip: "arco", alt: "Embarcaciones junto al Arco de Cabo San Lucas", pie: "El destino" },
  { clip: "yate", alt: "Yate navegando en mar abierto", pie: "El regreso" },
];

const entre01 = (n: number) => Math.min(1, Math.max(0, n));

/** Cuatro tomas que suben una tras otra conforme se baja por la página; cada video arranca cuando su columna ya llegó
 *  y se pausa si se regresa o sale de pantalla. Con "menos movimiento" o ahorro de datos quedan las fotos quietas. */
export function Galeria() {
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = lista.current;
    if (!ul) return;
    const ahorro = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (ahorro || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const celdas = Array.from(ul.children) as HTMLElement[];
    let cuadro = 0;

    function pintar() {
      cuadro = 0;
      const alto = window.innerHeight;
      const columnas = window.matchMedia("(min-width: 1024px)").matches ? 4 : 2;
      celdas.forEach((celda, i) => {
        // Se mide la celda, que no se mueve; lo que se desplaza es su contenido
        const r = celda.getBoundingClientRect();
        const recorrido = (alto - r.top) / (alto * 0.75);
        const avance = entre01((recorrido - (i % columnas) * 0.14) / 0.6);
        const suave = 1 - (1 - avance) ** 3;
        const marco = celda.firstElementChild as HTMLElement;
        marco.style.transform = `translate3d(0, ${(1 - suave) * 140}px, 0) scale(${0.9 + suave * 0.1})`;
        marco.style.opacity = String(0.15 + suave * 0.85);
        const video = marco.querySelector("video")!;
        if (avance > 0 && !video.getAttribute("src")) video.src = video.dataset.src!;
        const reproducir = avance > 0.55 && r.bottom > 0;
        if (reproducir && video.paused) video.play().catch(() => {});
        if (!reproducir && !video.paused) video.pause();
      });
    }
    const pedir = () => { cuadro ||= requestAnimationFrame(pintar); };
    pintar();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
    };
  }, []);

  return (
    <ul ref={lista} className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {TOMAS.map((t) => (
        <li key={t.clip}>
          <figure className="relative aspect-[4/5] origin-bottom overflow-hidden rounded-2xl bg-white/5 will-change-transform md:rounded-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/media/v2/g-${t.clip}.jpg`} alt={t.alt} loading="lazy" width={720} height={900} className="absolute inset-0 h-full w-full object-cover" />
            <video data-src={`/media/v2/g-${t.clip}.mp4`} muted loop playsInline preload="none" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 [&[src]]:opacity-100" poster={`/media/v2/g-${t.clip}.jpg`} />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/80 to-transparent p-4 pt-12 text-sm font-semibold text-white md:p-6 md:pt-16">{t.pie}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
