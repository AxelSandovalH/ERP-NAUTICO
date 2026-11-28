// Reglas puras de la pesca (sin BD). Fechas "YYYY-MM-DD" del negocio.

export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] as const;

/** ¿La fecha cae en la veda? Los meses van de 1 a 12 y la veda puede cruzar el año (11 a 2). */
export function enVeda(fecha: string, desde: number | null | undefined, hasta: number | null | undefined): boolean {
  if (!desde || !hasta) return false;
  const mes = Number(fecha.slice(5, 7));
  return desde <= hasta ? mes >= desde && mes <= hasta : mes >= desde || mes <= hasta;
}

export const textoVeda = (desde: number | null | undefined, hasta: number | null | undefined, t: (texto: string) => string = (x) => x) =>
  desde && hasta ? `${t(MESES[desde - 1])}${t(" a ")}${t(MESES[hasta - 1])}` : null;

export type DatosEspecie = { nombre: string; vedaDesdeMes?: number | null; vedaHastaMes?: number | null; tallaMinimaCm?: number | null };

export function errorDeEspecie(e: DatosEspecie): string | null {
  if (e.nombre.trim().length < 2) return "Escribe el nombre de la especie.";
  const mes = (n: number | null | undefined) => n == null || (Number.isInteger(n) && n >= 1 && n <= 12);
  if (!mes(e.vedaDesdeMes) || !mes(e.vedaHastaMes)) return "Los meses de veda van del 1 al 12.";
  if ((e.vedaDesdeMes == null) !== (e.vedaHastaMes == null)) return "Indica el mes de inicio y el de fin de la veda.";
  if (e.tallaMinimaCm != null && (!Number.isInteger(e.tallaMinimaCm) || e.tallaMinimaCm < 1 || e.tallaMinimaCm > 500)) return "La talla mínima debe ser de 1 a 500 cm.";
  return null;
}

export type DatosCaptura = { cantidad: number; pesoGramos?: number | null; tallaCm?: number | null; liberada: boolean };

/** Valida una captura contra la especie y la fecha de la salida. Lo liberado siempre se puede registrar. */
export function errorDeCaptura(c: DatosCaptura, esp: { nombre: string; vedaDesdeMes?: number | null; vedaHastaMes?: number | null; tallaMinimaCm?: number | null }, fecha: string): string | null {
  if (!Number.isInteger(c.cantidad) || c.cantidad < 1 || c.cantidad > 500) return "La cantidad debe ser de 1 a 500.";
  if (c.pesoGramos != null && (!Number.isInteger(c.pesoGramos) || c.pesoGramos < 1 || c.pesoGramos > 2_000_000)) return "Peso inválido.";
  if (c.tallaCm != null && (!Number.isInteger(c.tallaCm) || c.tallaCm < 1 || c.tallaCm > 500)) return "Talla inválida.";
  if (c.liberada) return null;
  if (enVeda(fecha, esp.vedaDesdeMes, esp.vedaHastaMes)) return `${esp.nombre} está en veda (${textoVeda(esp.vedaDesdeMes, esp.vedaHastaMes)}): solo puede registrarse como liberada.`;
  if (esp.tallaMinimaCm && c.tallaCm != null && c.tallaCm < esp.tallaMinimaCm) return `${esp.nombre} mide menos de la talla mínima (${esp.tallaMinimaCm} cm): registra la captura como liberada.`;
  return null;
}

export type FilaCaptura = { especie: string; cantidad: number; pesoGramos: number | null; liberada: boolean };

/** Resumen por especie: piezas retenidas, liberadas y peso total. */
export function resumenCapturas(filas: FilaCaptura[]) {
  const m = new Map<string, { especie: string; retenidas: number; liberadas: number; pesoGramos: number }>();
  for (const f of filas) {
    const r = m.get(f.especie) ?? { especie: f.especie, retenidas: 0, liberadas: 0, pesoGramos: 0 };
    if (f.liberada) r.liberadas += f.cantidad; else r.retenidas += f.cantidad;
    r.pesoGramos += f.pesoGramos ?? 0;
    m.set(f.especie, r);
  }
  return [...m.values()].sort((a, b) => b.retenidas + b.liberadas - (a.retenidas + a.liberadas));
}
