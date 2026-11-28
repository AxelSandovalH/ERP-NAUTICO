import { describe, expect, it } from "vitest";
import { fechaLarga, nombreMes, periodoEnIdioma } from "@/lib/fechas";
import { MODULOS, PLANES } from "@/modules/registry";
import * as etiquetas from "@/lib/etiquetas";
import { EN } from "./en";
import { aIdioma, traducir } from "./traducir";

const huecos = (t: string) => [...new Set(t.match(/\{\d+\}/g) ?? [])].sort();

describe("traducir", () => {
  it("en español deja el texto igual e interpola", () => {
    expect(traducir("es", "Guardar")).toBe("Guardar");
    expect(traducir("es", "Hola, {0}", { 0: "Ana" })).toBe("Hola, Ana");
  });
  it("en inglés traduce, conserva espacios y deja lo desconocido", () => {
    expect(traducir("en", " Guardar ")).toBe(" Save ");
    expect(traducir("en", "Hola, {0}", { 0: "Ana" })).toBe("Hi, Ana");
    expect(traducir("en", "Texto sin traducción")).toBe("Texto sin traducción");
  });
  it("traduce mensajes ya armados en el servidor", () => {
    expect(traducir("en", "No se puede pasar de COMPLETADA a PENDIENTE.")).toBe("You can't go from COMPLETADA to PENDIENTE.");
    expect(traducir("en", "Ana Pérez no está activo.")).toBe("Ana Pérez isn't active.");
  });
  it("solo acepta idiomas conocidos", () => {
    expect(aIdioma("en")).toBe("en");
    expect(aIdioma("fr")).toBe("es");
    expect(aIdioma(undefined)).toBe("es");
  });
  it("las traducciones no usan huecos que el original no tiene", () => {
    for (const [es, en] of Object.entries(EN)) expect(huecos(es), es).toEqual(expect.arrayContaining(huecos(en)));
  });
  it("cubre etiquetas, planes y módulos", () => {
    const textos = [
      ...Object.entries(etiquetas).filter(([k]) => !/^(TONO|SIMBOLO)/.test(k)).flatMap(([, v]) => Object.values(v as Record<string, string>)),
      ...Object.values(MODULOS).flatMap((m) => [m.nombre, m.descripcion, ...m.nav.map((n) => n.etiqueta)]),
      ...Object.values(PLANES).flatMap((p) => [p.nombre, p.resumen, ...p.caracteristicas.map((c) => c.etiqueta)]),
    ];
    // Palabras que se escriben igual en ambos idiomas
    const iguales = new Set(["Concierge", "Panga", "Manual", "Control", "Enterprise", "Total", "Base", "Web"]);
    expect(textos.filter((t) => !EN[t] && !iguales.has(t))).toEqual([]);
  });
  it("las fechas salen en el idioma pedido", () => {
    expect(fechaLarga("2026-03-05", "en")).toBe("Thursday, March 5, 2026");
    expect(nombreMes("2026-03", "en")).toBe("March 2026");
    expect(periodoEnIdioma("Semana 2 mar – 8 mar 2026", "en")).toBe("Week 2 Mar – 8 Mar 2026");
    expect(periodoEnIdioma("1–15 de marzo 2026", "en")).toBe("1–15 March 2026");
  });
});
