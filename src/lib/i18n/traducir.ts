// Bilingüe es/en. El texto en español es la clave: lo que no esté en el diccionario se muestra tal cual.
import { EN } from "./en";

export const IDIOMAS = ["es", "en"] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const COOKIE_IDIOMA = "idioma";
export const aIdioma = (v: unknown): Idioma => (v === "en" ? "en" : "es");
/** Locale para fechas (el dinero se formata igual en ambos idiomas: es-MX). */
export const localeDe = (idioma: Idioma) => (idioma === "en" ? "en-US" : "es-MX");

export type Variables = Record<string, string | number | null | undefined>;
export type Traductor = ((texto: string, vars?: Variables) => string) & { idioma: Idioma };

// Claves con huecos ({0}, {1}…): permiten traducir mensajes ya armados en el servidor.
let patrones: { re: RegExp; huecos: string[]; en: string; peso: number }[] | null = null;
function buscarPatron(texto: string): string | null {
  patrones ??= Object.entries(EN)
    .filter(([es]) => /\{\w+\}/.test(es) && es.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "").length >= 3)
    .map(([es, en]) => {
      const partes = es.split(/\{(\w+)\}/);
      const re = partes.map((p, i) => (i % 2 ? "([\\s\\S]*?)" : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("");
      return { re: new RegExp(`^${re}$`), huecos: partes.filter((_, i) => i % 2), en, peso: es.replace(/\{\w+\}/g, "").length };
    })
    .sort((a, b) => b.peso - a.peso);
  for (const p of patrones) {
    const m = p.re.exec(texto);
    if (m) return interpolar(p.en, Object.fromEntries(p.huecos.map((h, i) => [h, EN[m[i + 1]] ?? m[i + 1]])));
  }
  return null;
}

const interpolar = (texto: string, vars?: Variables) =>
  vars ? texto.replace(/\{(\w+)\}/g, (todo, k) => (k in vars ? String(vars[k] ?? "") : todo)) : texto;

export function traducir(idioma: Idioma, texto: string, vars?: Variables): string {
  if (idioma === "es") return interpolar(texto, vars);
  const [, antes, centro, despues] = /^(\s*)([\s\S]*?)(\s*)$/.exec(texto)!;
  if (!centro) return texto;
  const en = EN[centro] ?? (vars ? undefined : buscarPatron(centro) ?? undefined);
  return antes + interpolar(en ?? centro, vars) + despues;
}

export const crearTraductor = (idioma: Idioma): Traductor =>
  Object.assign((texto: string, vars?: Variables) => traducir(idioma, texto, vars), { idioma });
