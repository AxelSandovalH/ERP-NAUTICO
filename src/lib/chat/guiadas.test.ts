import { describe, expect, it } from "vitest";
import { SIN_RESPUESTA, responder } from "./guiadas";
import { respuestasGuiadas } from "./respuestas";

const g = respuestasGuiadas();

describe("respuestas guiadas", () => {
  it("contesta las sugerencias del chat", () => {
    expect(responder("¿Cuánto cuesta?", g)).toContain("Enterprise");
    expect(responder("¿Qué incluye cada plan?", g)).toContain("Gestión suma");
    expect(responder("Quiero una demostración", g)).toContain("624 237 0966");
  });
  it("marca buceo, pesca e importación como próximos y no ofrece prueba gratis", () => {
    expect(responder("¿Tienen módulo de buceo?", g)).toContain("próximamente");
    expect(responder("¿Puedo importar desde Excel?", g)).toContain("próximamente");
    expect(responder("¿Hay prueba gratis?", g)).toContain("demostración");
    expect(g.some((x) => /sin tarjeta|días/.test(x.respuesta))).toBe(false);
  });
  it("ofrece el sitio web a la medida como servicio aparte", () => {
    for (const p of ["¿Hacen páginas web?", "¿Tienen booking engine?", "Quiero reservas en línea"]) expect(responder(p, g)).toContain("aparte de los planes");
  });
  it("no promete facturación ni inventa costos", () => {
    expect(responder("¿Hacen facturas?", g)).toContain("todavía no está disponible");
    expect(responder("¿Cuánto cuesta la implementación?", g)).toContain("se cotiza");
  });
  it("entiende que preguntar por el teléfono es preguntar por el celular", () => {
    expect(responder("¿Funciona en el teléfono?", g)).toContain("se instala desde el navegador");
  });
  it("entiende preguntas en inglés", () => {
    expect(responder("How much does it cost?", g)).toContain("Precios al mes");
    expect(responder("What does each plan include?", g)).toContain("Gestión suma");
    expect(responder("I want a demo", g)).toContain("624 237 0966");
    expect(responder("Does it work on my phone?", g)).toContain("se instala desde el navegador");
  });
  it("manda a WhatsApp lo que no sabe, sin confundirse con partes de palabras", () => {
    expect(responder("¿Venden refacciones?", g)).toBe(SIN_RESPUESTA);
    expect(responder("whatsapp", g)).toBe(SIN_RESPUESTA);
  });
});
