import { describe, expect, it } from "vitest";
import { leerCsv } from "@/lib/conciliacion/csv";
import { ENTIDADES, dineroDe, fechaDe, horaDe, leerFilas, opcionDe, plantillaCsv } from "./plantillas";

describe("plantillas de importación", () => {
  it("cada plantilla descargada se reconoce completa", () => {
    for (const e of ENTIDADES) {
      const r = leerFilas(e, [...leerCsv(plantillaCsv(e)), ["x"]]);
      expect(r.faltan).toEqual([]);
      expect(r.ignoradas).toEqual([]);
    }
  });
  it("acepta alias, acentos y otro orden; avisa lo que falta y lo que sobra", () => {
    const r = leerFilas("clientes", [["EMAIL", "Cliente", "VIP"], ["a@b.com", " Ana ", "sí"], ["", "", ""]]);
    expect(r.filas).toEqual([{ fila: 2, datos: { nombre: "Ana", telefono: "", correo: "a@b.com", notas: "" } }]);
    expect(r.ignoradas).toEqual(["VIP"]);
    expect(leerFilas("tarifas", [["Barco", "Horas"]]).faltan).toEqual(["Nombre de la tarifa", "Precio"]);
  });
  it("el título exacto manda sobre el alias", () => {
    const r = leerFilas("reservas", [["Precio", "Total"], ["1", "2"]]);
    expect(r.filas[0].datos.total).toBe("2");
  });
  it("lee fechas, horas e importes y rechaza lo ambiguo", () => {
    expect(fechaDe("5/3/2027")).toBe("2027-03-05");
    expect(() => fechaDe("31/02/2027")).toThrow(/inválida/);
    expect(horaDe("14:30")).toBe(870);
    expect(horaDe("2:30 p.m.")).toBe(870);
    expect(horaDe("12 am")).toBe(0);
    expect(() => horaDe("25:00")).toThrow();
    expect(dineroDe("$18,000.50", "Total")).toBe(1_800_050);
    expect(() => dineroDe("1.500,00", "Total")).toThrow();
    expect(() => dineroDe("-5", "Total")).toThrow();
    expect(opcionDe("Catamarán", "Tipo", { catamaran: "CATAMARAN" })).toBe("CATAMARAN");
  });
});
