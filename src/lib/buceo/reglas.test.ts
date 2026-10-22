import { describe, expect, it } from "vitest";
import { cumpleNivel, pendientesDeBuceador, preparacionDeSalida, revisionVencida } from "./reglas";

describe("reglas de buceo", () => {
  it("compara niveles de certificación", () => {
    expect(cumpleNivel("ADVANCED", "OPEN_WATER")).toBe(true);
    expect(cumpleNivel("SIN_CERTIFICACION", "OPEN_WATER")).toBe(false);
    expect(cumpleNivel("SIN_CERTIFICACION", null)).toBe(true);
  });
  it("detecta revisiones vencidas a la fecha de la salida", () => {
    expect(revisionVencida("2031-07-09", "2031-07-10")).toBe(true);
    expect(revisionVencida("2031-07-10", "2031-07-10")).toBe(false);
    expect(revisionVencida(null, "2031-07-10")).toBe(false);
  });
  it("lista los pendientes del buceador", () => {
    expect(pendientesDeBuceador({ nivel: "OPEN_WATER", fichaMedicaOk: true, exencionFirmada: true }, "OPEN_WATER")).toEqual([]);
    expect(pendientesDeBuceador({ nivel: "SIN_CERTIFICACION", fichaMedicaOk: false, exencionFirmada: false }, "OPEN_WATER")).toHaveLength(3);
  });
  it("resume la preparación ignorando reservas canceladas", () => {
    const listo = { nivel: "OPEN_WATER" as const, fichaMedicaOk: true, exencionFirmada: true };
    const p = preparacionDeSalida([
      { pax: 3, estado: "CONFIRMADA", buceadores: [listo, { ...listo, exencionFirmada: false }] },
      { pax: 5, estado: "CANCELADA", buceadores: [listo] },
    ], null);
    expect(p).toEqual({ buceadores: 2, pax: 3, listos: 1, conAlerta: 1, faltanPorRegistrar: 1 });
  });
});
