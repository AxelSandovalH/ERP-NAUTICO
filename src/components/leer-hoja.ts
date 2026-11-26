import { leerCsv } from "@/lib/conciliacion/csv";

/** Celdas de Excel a texto: fechas como YYYY-MM-DD (Excel las guarda en UTC), horas como HH:MM y decimales con dos lugares. */
function aTexto(v: unknown): string {
  if (v === null || v === undefined) return "";
  // Una celda que solo tiene hora llega como una fecha de 1899
  if (v instanceof Date) return v.getUTCFullYear() < 1901 ? v.toISOString().slice(11, 16) : v.toISOString().slice(0, 10);
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : v.toFixed(2);
  return String(v).trim();
}

/** Lee un CSV o .xlsx (primera hoja) como tabla de texto. Corre en el navegador. */
export async function leerHoja(archivo: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(archivo.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    return (await readSheet(archivo)).map((fila) => fila.map(aTexto));
  }
  if (/\.xls$/i.test(archivo.name)) throw new Error("Los .xls antiguos no se pueden leer: en Excel usa «Guardar como» y elige CSV o .xlsx.");
  const bytes = await archivo.arrayBuffer();
  // Excel y muchos bancos exportan en Windows-1252; si no es UTF-8 válido se lee así para no romper los acentos
  let texto: string;
  try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { texto = new TextDecoder("windows-1252").decode(bytes); }
  return leerCsv(texto);
}
