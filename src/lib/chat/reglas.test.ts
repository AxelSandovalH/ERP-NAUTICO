import { describe, expect, it } from "vitest";
import { GLOBAL_AL_DIA, MAX_CARACTERES, MAX_MENSAJES, POR_IP_AL_DIA, apartar, leerMensajes, type Uso } from "./reglas";

const u = (content: string) => ({ role: "user" as const, content });
const a = (content: string) => ({ role: "assistant" as const, content });

describe("leerMensajes", () => {
  it("quita el saludo inicial y recorta preguntas largas", () => {
    const r = leerMensajes({ messages: [a("Hola"), u("x".repeat(900))] })!;
    expect(r).toHaveLength(1);
    expect(r[0].content).toHaveLength(MAX_CARACTERES);
  });
  it("limita el historial y siempre empieza con una pregunta", () => {
    const largo = Array.from({ length: 41 }, (_, i) => (i % 2 ? a("r") : u("p")));
    const r = leerMensajes({ messages: largo })!;
    expect(r.length).toBeLessThanOrEqual(MAX_MENSAJES);
    expect(r[0].role).toBe("user");
  });
  it("rechaza lo que no termina en pregunta o no tiene la forma esperada", () => {
    expect(leerMensajes({ messages: [u("hola"), a("hola")] })).toBeNull();
    expect(leerMensajes({ messages: [u("   ")] })).toBeNull();
    expect(leerMensajes({ messages: [{ role: "system", content: "x" }] })).toBeNull();
    expect(leerMensajes(null)).toBeNull();
  });
});

describe("apartar", () => {
  const nuevo = (): Uso => ({ dia: "", ips: new Map(), total: 0 });
  it("corta por visitante y se reinicia al otro día", () => {
    const uso = nuevo();
    for (let i = 0; i < POR_IP_AL_DIA; i++) expect(apartar(uso, "a", "2026-01-01")).toBe(true);
    expect(apartar(uso, "a", "2026-01-01")).toBe(false);
    expect(apartar(uso, "b", "2026-01-01")).toBe(true);
    expect(apartar(uso, "a", "2026-01-02")).toBe(true);
  });
  it("corta por el total del día", () => {
    const uso = nuevo();
    for (let i = 0; i < GLOBAL_AL_DIA; i++) apartar(uso, `ip${i}`, "2026-01-01");
    expect(apartar(uso, "otra", "2026-01-01")).toBe(false);
  });
});
