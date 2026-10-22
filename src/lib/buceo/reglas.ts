// Reglas puras del buceo (sin BD). Fechas "YYYY-MM-DD" del negocio.

export const NIVELES_BUCEO = {
  SIN_CERTIFICACION: "Sin certificación (bautizo)", OPEN_WATER: "Open Water", ADVANCED: "Advanced", RESCUE: "Rescue", DIVEMASTER: "Divemaster", INSTRUCTOR: "Instructor",
} as const;
export type NivelBuceoId = keyof typeof NIVELES_BUCEO;

const ORDEN: NivelBuceoId[] = ["SIN_CERTIFICACION", "OPEN_WATER", "ADVANCED", "RESCUE", "DIVEMASTER", "INSTRUCTOR"];
export const rangoNivel = (n: NivelBuceoId) => ORDEN.indexOf(n);
/** ¿El buceador tiene el nivel que pide la inmersión? Sin requisito (null) siempre cumple. */
export const cumpleNivel = (nivel: NivelBuceoId, minimo: NivelBuceoId | null | undefined) => !minimo || rangoNivel(nivel) >= rangoNivel(minimo);

export const TIPOS_EQUIPO = { CHALECO: "Chaleco (BCD)", REGULADOR: "Regulador", TRAJE: "Traje", ALETAS: "Aletas", MASCARA: "Máscara", TANQUE: "Tanque", OTRO: "Otro" } as const;
export const ESTADOS_EQUIPO = { DISPONIBLE: "Disponible", MANTENIMIENTO: "En mantenimiento", BAJA: "De baja" } as const;
export const TALLAS = ["XS", "S", "M", "L", "XL", "XXL"] as const;

/** La revisión (o la prueba hidrostática de un tanque) ya pasó a la fecha de la salida. */
export const revisionVencida = (proximaRevision: string | null | undefined, fecha: string) => !!proximaRevision && proximaRevision < fecha;

export type DatosBuceador = { nombre: string; nivel: NivelBuceoId; ultimaInmersion?: string | null };

export function errorDeBuceador(b: DatosBuceador): string | null {
  if (b.nombre.trim().length < 2) return "Escribe el nombre del buceador.";
  if (!(b.nivel in NIVELES_BUCEO)) return "Nivel de certificación inválido.";
  return null;
}

export type EstadoBuceador = { nivel: NivelBuceoId; fichaMedicaOk: boolean; exencionFirmada: boolean };

/** Pendientes de un buceador antes de salir, en español (vacío = listo). */
export function pendientesDeBuceador(b: EstadoBuceador, nivelMinimo: NivelBuceoId | null | undefined): string[] {
  const p: string[] = [];
  if (!cumpleNivel(b.nivel, nivelMinimo)) p.push(`Necesita ${NIVELES_BUCEO[nivelMinimo as NivelBuceoId]}`);
  if (!b.fichaMedicaOk) p.push("Falta ficha médica");
  if (!b.exencionFirmada) p.push("Falta exención firmada");
  return p;
}

export type Preparacion = { buceadores: number; pax: number; listos: number; conAlerta: number; faltanPorRegistrar: number };

/** Resumen de la salida: cuántos buceadores están listos, con alertas, y cuántos faltan por registrar. */
export function preparacionDeSalida(reservas: { pax: number; estado: string; buceadores: EstadoBuceador[] }[], nivelMinimo: NivelBuceoId | null | undefined): Preparacion {
  const vivas = reservas.filter((r) => r.estado !== "CANCELADA");
  const buceadores = vivas.flatMap((r) => r.buceadores);
  const listos = buceadores.filter((b) => pendientesDeBuceador(b, nivelMinimo).length === 0).length;
  const pax = vivas.reduce((a, r) => a + r.pax, 0);
  return { buceadores: buceadores.length, pax, listos, conAlerta: buceadores.length - listos, faltanPorRegistrar: Math.max(0, pax - buceadores.length) };
}
