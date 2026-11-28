"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { crearTraductor, type Idioma } from "./traducir";

const Contexto = createContext<Idioma>("es");

export function IdiomaProvider({ idioma, children }: { idioma: Idioma; children: ReactNode }) {
  return <Contexto.Provider value={idioma}>{children}</Contexto.Provider>;
}

export function useT() {
  const idioma = useContext(Contexto);
  return useMemo(() => crearTraductor(idioma), [idioma]);
}
