import { describe, expect, it } from "vitest";
import { enVeda, errorDeCaptura, errorDeEspecie, resumenCapturas, textoVeda } from "./reglas";

describe("reglas de pesca", () => {
  it("la veda puede cruzar el año", () => {
    expect(enVeda("2031-12-15", 11, 2)).toBe(true);
    expect(enVeda("2031-01-15", 11, 2)).toBe(true);
    expect(enVeda("2031-06-15", 11, 2)).toBe(false);
    expect(enVeda("2031-06-15", 5, 7)).toBe(true);
    expect(enVeda("2031-06-15", null, null)).toBe(false);
    expect(textoVeda(11, 2)).toBe("noviembre a febrero");
  });
  it("valida la especie", () => {
    expect(errorDeEspecie({ nombre: "A" })).toMatch(/nombre/);
    expect(errorDeEspecie({ nombre: "Dorado", vedaDesdeMes: 13, vedaHastaMes: 2 })).toMatch(/1 al 12/);
    expect(errorDeEspecie({ nombre: "Dorado", vedaDesdeMes: 5 })).toMatch(/inicio y el de fin/);
    expect(errorDeEspecie({ nombre: "Dorado", tallaMinimaCm: 40 })).toBeNull();
  });
  it("bloquea lo retenido en veda o bajo talla, pero deja liberar", () => {
    const esp = { nombre: "Robalo", vedaDesdeMes: 6, vedaHastaMes: 8, tallaMinimaCm: 50 };
    expect(errorDeCaptura({ cantidad: 1, liberada: false }, esp, "2031-07-10")).toMatch(/veda/);
    expect(errorDeCaptura({ cantidad: 1, liberada: true }, esp, "2031-07-10")).toBeNull();
    expect(errorDeCaptura({ cantidad: 1, tallaCm: 40, liberada: false }, esp, "2031-03-10")).toMatch(/talla mínima/);
    expect(errorDeCaptura({ cantidad: 1, tallaCm: 55, liberada: false }, esp, "2031-03-10")).toBeNull();
    expect(errorDeCaptura({ cantidad: 0, liberada: true }, esp, "2031-03-10")).toMatch(/cantidad/);
  });
  it("resume por especie", () => {
    const r = resumenCapturas([
      { especie: "Dorado", cantidad: 2, pesoGramos: 3000, liberada: false },
      { especie: "Dorado", cantidad: 1, pesoGramos: null, liberada: true },
      { especie: "Atún", cantidad: 1, pesoGramos: 9000, liberada: false },
    ]);
    expect(r[0]).toEqual({ especie: "Dorado", retenidas: 2, liberadas: 1, pesoGramos: 3000 });
  });
});
