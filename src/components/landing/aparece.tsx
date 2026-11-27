"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** El contenido sube y aparece al llegar a él. Llega visible del servidor: solo se oculta lo que aún está debajo de la pantalla. */
export function Aparece({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    const oculto = ["opacity-0", "translate-y-10"];
    el.classList.add(...oculto);
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      el.classList.remove(...oculto);
      o.disconnect();
    }, { rootMargin: "0px 0px -12% 0px" });
    o.observe(el);
    return () => { o.disconnect(); el.classList.remove(...oculto); };
  }, []);
  return <div ref={ref} className={`transition-[opacity,translate] duration-700 ease-out ${className}`}>{children}</div>;
}
