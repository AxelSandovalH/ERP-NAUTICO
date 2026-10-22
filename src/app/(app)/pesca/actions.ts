"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { permiso } from "@/lib/actividades/modulos";
import { ErrorActividades } from "@/lib/actividades/servicio";
import { alternarEspecie, alternarZona, eliminarCaptura, guardarEspecie, guardarZona, registrarCaptura } from "@/lib/pesca/servicio";
import type { EstadoForm } from "@/components/formulario";

const refrescar = () => { revalidatePath("/pesca", "layout"); };

async function conErrores<T>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try { return await fn(); } catch (e) {
    if (e instanceof ErrorActividades) return { error: e.message };
    throw e;
  }
}
const entero = (v: string | undefined) => (v && v.trim() ? Number(v) : undefined);

const especieSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre de la especie").max(60),
  nombreCientifico: z.string().trim().max(80).optional(),
  vedaDesdeMes: z.string().optional(),
  vedaHastaMes: z.string().optional(),
  tallaMinimaCm: z.string().optional(),
  notas: z.string().trim().max(500).optional(),
});

export async function guardarEspecieAccion(id: string | null, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await requireModulo("pesca", permiso("pesca", "escribir"));
  const p = especieSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => guardarEspecie(tx, s.tenantId, id, {
    ...p.data, vedaDesdeMes: entero(p.data.vedaDesdeMes) ?? null, vedaHastaMes: entero(p.data.vedaHastaMes) ?? null, tallaMinimaCm: entero(p.data.tallaMinimaCm) ?? null,
  })));
  if (r && "error" in r) return { error: r.error };
  refrescar();
  return { ok: id ? "Especie actualizada." : "Especie agregada." };
}

export async function alternarEspecieAccion(id: string, activa: boolean) {
  const s = await requireModulo("pesca", permiso("pesca", "escribir"));
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => alternarEspecie(tx, id, activa)));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}

export async function guardarZonaAccion(id: string | null, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await requireModulo("pesca", permiso("pesca", "escribir"));
  const p = z.object({ nombre: z.string().trim().min(2, "Escribe el nombre de la zona").max(60), descripcion: z.string().trim().max(300).optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => guardarZona(tx, s.tenantId, id, p.data)));
  if (r && "error" in r) return { error: r.error };
  refrescar();
  return { ok: id ? "Zona actualizada." : "Zona agregada." };
}

export async function alternarZonaAccion(id: string, activa: boolean) {
  const s = await requireModulo("pesca", permiso("pesca", "escribir"));
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => alternarZona(tx, id, activa)));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}

const capturaSchema = z.object({
  especieId: z.string().min(1, "Elige la especie"),
  reservaId: z.string().optional(),
  cantidad: z.string().min(1, "Indica la cantidad"),
  pesoKg: z.string().optional(),
  tallaCm: z.string().optional(),
  notas: z.string().trim().max(300).optional(),
});

export async function registrarCapturaAccion(salidaId: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await requireModulo("pesca", permiso("pesca", "escribir"));
  const p = capturaSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const kg = p.data.pesoKg?.trim() ? Number(p.data.pesoKg.replace(",", ".")) : undefined;
  if (kg !== undefined && !(kg > 0)) return { error: "Peso inválido." };
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => registrarCaptura(tx, s.tenantId, {
    salidaId, reservaActividadId: p.data.reservaId || null, especieId: p.data.especieId, cantidad: Number(p.data.cantidad),
    pesoGramos: kg === undefined ? null : Math.round(kg * 1000), tallaCm: entero(p.data.tallaCm) ?? null, liberada: fd.get("liberada") === "on", notas: p.data.notas,
  })));
  if (r && "error" in r) return { error: r.error };
  refrescar();
  return { ok: "Captura registrada." };
}

export async function eliminarCapturaAccion(id: string) {
  const s = await requireModulo("pesca", permiso("pesca", "escribir"));
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => eliminarCaptura(tx, id)));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}
