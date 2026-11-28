"use client";
import { useT } from "@/lib/i18n/client";
import { useEffect, useRef } from "react";

const FOTOS = [
  { foto: "ferretti88", alt: "Yate de lujo frente al Arco de Cabo San Lucas", pie: "Yates" },
  { foto: "catamaran2", alt: "Catamarán anclado con inflables y tablas", pie: "Catamaranes" },
  { foto: "waveruner", alt: "Motos acuáticas en la orilla de una playa", pie: "Motos acuáticas" },
  { foto: "azimut68", alt: "Yate navegando junto a la costa rocosa", pie: "Charters" },
];

const entre01 = (n: number) => Math.min(1, Math.max(0, n));

/** Cuatro fotos que suben una tras otra conforme se baja por la página, mientras cada imagen se va acercando a su encuadre.
 *  Con "menos movimiento" quedan quietas. */
export function Galeria() {
  const tr = useT();
  const lista = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = lista.current;
    if (!ul || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
        // La foto sigue moviéndose mientras la columna cruza la pantalla
        const paso = entre01((alto - r.top) / (alto + r.height));
        (marco.firstElementChild as HTMLElement).style.transform = `scale(${1.25 - paso * 0.25})`;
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
      {FOTOS.map((f) => (
        <li key={f.foto}>
          <figure className="relative aspect-[4/5] origin-bottom overflow-hidden rounded-2xl bg-white/5 will-change-transform md:rounded-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/media/v2/barco-${f.foto}.jpg`} alt={tr(f.alt)} loading="lazy" width={1000} height={1250} className="absolute inset-0 h-full w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/80 to-transparent p-4 pt-12 text-sm font-semibold text-white md:p-6 md:pt-16">{tr(f.pie)}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
