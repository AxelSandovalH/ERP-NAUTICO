import { describe, expect, it } from "vitest";
import { SIN_RESPUESTA, responder } from "./guiadas";
import { respuestasGuiadas } from "./respuestas";

const g = respuestasGuiadas();

describe("respuestas guiadas", () => {
  it("contesta las sugerencias del chat", () => {
    expect(responder("¿Cuánto cuesta?", g)).toContain("Enterprise");
    expect(responder("¿Qué incluye la prueba?", g)).toContain("sin tarjeta");
    expect(responder("Quiero una demostración", g)).toContain("624 237 0966");
  });
  it("no promete facturación ni inventa costos", () => {
    expect(responder("¿Hacen facturas?", g)).toContain("todavía no está disponible");
    expect(responder("¿Cuánto cuesta la implementación?", g)).toContain("se cotiza");
  });
  it("entiende que preguntar por el teléfono es preguntar por el celular", () => {
    expect(responder("¿Funciona en el teléfono?", g)).toContain("se instala desde el navegador");
  });
  it("manda a WhatsApp lo que no sabe, sin confundirse con partes de palabras", () => {
    expect(responder("¿Venden refacciones?", g)).toBe(SIN_RESPUESTA);
    expect(responder("whatsapp", g)).toBe(SIN_RESPUESTA);
  });
});
