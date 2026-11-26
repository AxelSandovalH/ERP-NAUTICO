"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModulo } from "@/lib/auth/session";
import { puede } from "@/modules/permisos";
import { ENTIDADES, MAX_FILAS, leerFilas } from "@/lib/importar/plantillas";
import { importarEnEmpresa, type Resultado } from "@/lib/importar/servicio";

const esquema = z.object({
  entidad: z.enum(ENTIDADES),
  tabla: z.array(z.array(z.string().max(2500)).max(60)).min(1).max(MAX_FILAS + 50),
  simular: z.boolean(),
  conIngresos: z.boolean(),
});

export type Respuesta = { error: string } | { resultados: Resultado[]; ignoradas: string[] };

export async function importarAccion(entrada: unknown): Promise<Respuesta> {
  const p = esquema.safeParse(entrada);
  if (!p.success) return { error: "El archivo tiene un formato que no se puede importar (revisa que no sea demasiado grande)." };
  const { entidad, tabla, simular, conIngresos } = p.data;
  const modulo = entidad === "clientes" || entidad === "reservas" ? "reservas" : "flota";
  const s = await requireModulo(modulo, modulo === "flota" ? "flota:escribir" : "reservas:escribir");
  // La carga masiva es solo para administradores
  if (!puede(s.rol, "usuarios:administrar")) return { error: "Solo un administrador puede importar datos." };
  const { filas, faltan, ignoradas } = leerFilas(entidad, tabla);
  if (faltan.length) return { error: `Al archivo le ${faltan.length === 1 ? "falta la columna" : "faltan las columnas"}: ${faltan.join(", ")}.` };
  if (!filas.length) return { error: "El archivo no tiene filas con datos." };
  if (filas.length > MAX_FILAS) return { error: `El archivo tiene ${filas.length} filas; el máximo es ${MAX_FILAS}. Divídelo en partes.` };
  const resultados = await importarEnEmpresa({
    tenantId: s.tenantId, usuarioId: s.usuarioId, zonaHoraria: s.zonaHoraria,
    conIngresos: conIngresos && s.modulos.includes("ingresos"),
  }, entidad, filas, simular);
  if (!simular) revalidatePath("/", "layout");
  return { resultados, ignoradas };
}
