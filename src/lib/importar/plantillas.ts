// Plantillas de importación y lectura de filas (puro, sin BD). Corre en el navegador (encabezados) y en el servidor (validación).
import { esIso, pesosACentavos } from "@/lib/fechas";
import { horaAMinutos } from "@/lib/reservas/disponibilidad";

export const ENTIDADES = ["clientes", "embarcaciones", "tarifas", "reservas"] as const;
export type Entidad = (typeof ENTIDADES)[number];
// Cada fila hace varias consultas; con la app lejos de la base, más filas no caben en el tiempo de una petición
export const MAX_FILAS = 150;

export type Columna = { clave: string; titulo: string; obligatoria?: boolean; ayuda: string; ejemplo: string; alias?: string[] };

export const PLANTILLAS: Record<Entidad, { titulo: string; columnas: Columna[] }> = {
  clientes: {
    titulo: "Clientes",
    columnas: [
      { clave: "nombre", titulo: "Nombre", obligatoria: true, ayuda: "Nombre completo", ejemplo: "Laura Gómez", alias: ["cliente", "nombre completo", "name"] },
      { clave: "telefono", titulo: "Teléfono", ayuda: "Con lada", ejemplo: "624 555 0100", alias: ["celular", "whatsapp", "phone"] },
      { clave: "correo", titulo: "Correo", ayuda: "Correo electrónico", ejemplo: "laura@example.com", alias: ["email", "correo electronico", "e-mail"] },
      { clave: "notas", titulo: "Notas", ayuda: "Texto libre", ejemplo: "Prefiere salidas por la mañana", alias: ["comentarios"] },
    ],
  },
  embarcaciones: {
    titulo: "Embarcaciones",
    columnas: [
      { clave: "nombre", titulo: "Nombre", obligatoria: true, ayuda: "No se repite", ejemplo: "Catamarán Luna", alias: ["embarcacion", "barco"] },
      { clave: "tipo", titulo: "Tipo", obligatoria: true, ayuda: "Yate, Catamarán, Velero, Lancha, Moto acuática o Panga", ejemplo: "Catamarán" },
      { clave: "capacidad", titulo: "Capacidad", obligatoria: true, ayuda: "Pasajeros (1 a 500)", ejemplo: "20", alias: ["pasajeros", "pax"] },
      { clave: "eslora", titulo: "Eslora (pies)", ayuda: "Número entero", ejemplo: "42", alias: ["eslora", "pies", "longitud"] },
      { clave: "notas", titulo: "Notas", ayuda: "Texto libre", ejemplo: "Muelle 3", alias: ["comentarios"] },
    ],
  },
  tarifas: {
    titulo: "Tarifas",
    columnas: [
      { clave: "embarcacion", titulo: "Embarcación", obligatoria: true, ayuda: "Nombre exacto de una embarcación ya cargada", ejemplo: "Catamarán Luna", alias: ["barco"] },
      { clave: "nombre", titulo: "Nombre de la tarifa", obligatoria: true, ayuda: "P. ej. Tour 4 horas", ejemplo: "Tour 4 horas", alias: ["nombre", "tarifa"] },
      { clave: "horas", titulo: "Horas", obligatoria: true, ayuda: "De 0.5 a 24", ejemplo: "4", alias: ["duracion", "duracion (horas)"] },
      { clave: "precio", titulo: "Precio", obligatoria: true, ayuda: "En la moneda de tu empresa, sin símbolos", ejemplo: "18000", alias: ["importe", "costo"] },
    ],
  },
  reservas: {
    titulo: "Reservas",
    columnas: [
      { clave: "fecha", titulo: "Fecha", obligatoria: true, ayuda: "AAAA-MM-DD o DD/MM/AAAA", ejemplo: "2027-03-15" },
      { clave: "inicio", titulo: "Hora de inicio", obligatoria: true, ayuda: "24 horas, HH:MM", ejemplo: "10:00", alias: ["inicio", "hora", "salida"] },
      { clave: "fin", titulo: "Hora de fin", ayuda: "Si la dejas vacía se usa la duración de la tarifa", ejemplo: "14:00", alias: ["fin", "regreso"] },
      { clave: "embarcacion", titulo: "Embarcación", obligatoria: true, ayuda: "Nombre exacto de una embarcación ya cargada", ejemplo: "Catamarán Luna", alias: ["barco"] },
      { clave: "cliente", titulo: "Cliente", obligatoria: true, ayuda: "Si no existe, se crea", ejemplo: "Laura Gómez", alias: ["nombre", "nombre del cliente"] },
      { clave: "telefono", titulo: "Teléfono", ayuda: "Ayuda a identificar al cliente", ejemplo: "624 555 0100", alias: ["celular", "whatsapp"] },
      { clave: "correo", titulo: "Correo", ayuda: "Ayuda a identificar al cliente", ejemplo: "laura@example.com", alias: ["email"] },
      { clave: "pasajeros", titulo: "Pasajeros", obligatoria: true, ayuda: "No puede exceder la capacidad", ejemplo: "8", alias: ["pax", "personas"] },
      { clave: "tarifa", titulo: "Tarifa", ayuda: "Nombre de una tarifa de esa embarcación", ejemplo: "Tour 4 horas" },
      { clave: "total", titulo: "Total", ayuda: "Si lo dejas vacío se usa el precio de la tarifa", ejemplo: "18000", alias: ["precio", "importe"] },
      { clave: "anticipo", titulo: "Anticipo", ayuda: "Lo ya cobrado", ejemplo: "5000", alias: ["pagado", "abono", "deposito"] },
      { clave: "metodo", titulo: "Método de pago", ayuda: "Efectivo, Tarjeta, Transferencia u Otro", ejemplo: "Transferencia", alias: ["metodo", "forma de pago"] },
      { clave: "fechaAnticipo", titulo: "Fecha del anticipo", ayuda: "Si la dejas vacía se usa hoy", ejemplo: "2027-02-01", alias: ["fecha de pago"] },
      { clave: "estado", titulo: "Estado", ayuda: "Pendiente, Confirmada (por defecto), Completada o Cancelada", ejemplo: "Confirmada", alias: ["estatus", "status"] },
      { clave: "origen", titulo: "Origen", ayuda: "Directo (por defecto), Web, Agencia o Concierge", ejemplo: "Directo", alias: ["canal"] },
      { clave: "notas", titulo: "Notas", ayuda: "Texto libre", ejemplo: "Cumpleaños", alias: ["comentarios"] },
    ],
  },
};

/** Minúsculas, sin acentos ni espacios sobrantes: para comparar encabezados, nombres y opciones. */
export const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** CSV con solo los encabezados; el BOM hace que Excel respete los acentos. */
export const plantillaCsv = (e: Entidad) => "﻿" + PLANTILLAS[e].columnas.map((c) => (/[",;]/.test(c.titulo) ? `"${c.titulo.replace(/"/g, '""')}"` : c.titulo)).join(",") + "\r\n";

export type FilaLeida = { fila: number; datos: Record<string, string> };

/** Empata los encabezados del archivo con las columnas de la plantilla (por título o alias, sin importar el orden). */
export function leerFilas(entidad: Entidad, tabla: string[][]): { filas: FilaLeida[]; faltan: string[]; ignoradas: string[] } {
  const cols = PLANTILLAS[entidad].columnas;
  const encabezados = (tabla[0] ?? []).map(normalizar);
  const indice = new Map<string, number>();
  for (const c of cols) {
    // El título exacto manda sobre los alias
    let i = encabezados.indexOf(normalizar(c.titulo));
    if (i < 0) i = encabezados.findIndex((h, j) => !!h && (c.alias ?? []).map(normalizar).includes(h) && ![...indice.values()].includes(j));
    if (i >= 0) indice.set(c.clave, i);
  }
  const usados = new Set(indice.values());
  const faltan = cols.filter((c) => c.obligatoria && !indice.has(c.clave)).map((c) => c.titulo);
  const ignoradas = (tabla[0] ?? []).filter((h, i) => h.trim() && !usados.has(i));
  const filas = tabla.slice(1)
    .map((f, i) => ({ fila: i + 2, datos: Object.fromEntries(cols.map((c) => [c.clave, (indice.has(c.clave) ? f[indice.get(c.clave)!] ?? "" : "").trim()])) }))
    .filter((f) => Object.values(f.datos).some((v) => v !== ""));
  return { filas, faltan, ignoradas };
}

// ─── valores ─────────────────────────────────────────────────────────────────

export class ErrorFila extends Error {}

export function texto(d: Record<string, string>, clave: string, titulo: string, max = 120): string {
  const v = d[clave] ?? "";
  if (v.length > max) throw new ErrorFila(`${titulo}: máximo ${max} caracteres.`);
  return v;
}

export function requerido(d: Record<string, string>, clave: string, titulo: string, max = 120): string {
  const v = texto(d, clave, titulo, max);
  if (!v) throw new ErrorFila(`Falta ${titulo.toLowerCase()}.`);
  return v;
}

export function fechaDe(v: string, titulo = "Fecha"): string {
  const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(v);
  const iso = m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : v;
  if (!esIso(iso)) throw new ErrorFila(`${titulo} inválida: «${v}». Usa AAAA-MM-DD o DD/MM/AAAA.`);
  return iso;
}

/** "14:00", "9:30", "2:00 p.m." → minutos desde medianoche. */
export function horaDe(v: string, titulo = "Hora"): number {
  const m = /^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(a|p)\.?\s*m\.?$/i.exec(v.trim());
  let min: number | null;
  if (m) {
    const h = Number(m[1]), mi = Number(m[2] ?? 0);
    min = h >= 1 && h <= 12 && mi < 60 ? ((h % 12) + (m[3].toLowerCase() === "p" ? 12 : 0)) * 60 + mi : null;
  } else min = horaAMinutos(v.replace(/^(\d{1,2}:\d{2}):\d{2}$/, "$1"));
  if (min === null) throw new ErrorFila(`${titulo} inválida: «${v}». Usa HH:MM, p. ej. 14:00.`);
  return min;
}

export function enteroDe(v: string, titulo: string, min: number, max: number): number {
  const n = Number(v);
  if (!/^\d+(\.0+)?$/.test(v) || n < min || n > max) throw new ErrorFila(`${titulo}: escribe un número entero de ${min} a ${max}.`);
  return n;
}

/** Importe en pesos → centavos. Rechaza formatos ambiguos como «1.500,00». */
export function dineroDe(v: string, titulo: string): number {
  const limpio = v.replace(/[$\s]/g, "");
  const c = /^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(limpio) ? pesosACentavos(limpio) : null;
  if (c === null || c > 2_000_000_000) throw new ErrorFila(`${titulo} inválido: «${v}». Usa por ejemplo 18000 o 18,000.00.`);
  return c;
}

export function opcionDe<T extends string>(v: string, titulo: string, opciones: Record<string, T>, defecto?: T): T {
  if (!v && defecto) return defecto;
  const r = opciones[normalizar(v)];
  if (!r) throw new ErrorFila(`${titulo}: «${v}» no es válido (${[...new Set(Object.values(opciones))].map((o) => o.toLowerCase().replace("_", " ")).join(", ")}).`);
  return r;
}
