"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { permiso } from "@/lib/actividades/modulos";
import { ErrorActividades } from "@/lib/actividades/servicio";
import { actualizarBuceador, agregarBuceador, asignarEquipo, cambiarEstadoEquipo, eliminarBuceador, guardarEquipo, quitarEquipo } from "@/lib/buceo/servicio";
import type { EstadoForm } from "@/components/formulario";

const refrescar = () => { revalidatePath("/buceo", "layout"); };

async function conErrores<T>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try { return await fn(); } catch (e) {
    if (e instanceof ErrorActividades) return { error: e.message };
    throw e;
  }
}

const NIVELES = ["SIN_CERTIFICACION", "OPEN_WATER", "ADVANCED", "RESCUE", "DIVEMASTER", "INSTRUCTOR"] as const;
const buceadorSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre del buceador").max(80),
  nivel: z.enum(NIVELES),
  agencia: z.string().trim().max(40).optional(),
  numeroCertificacion: z.string().trim().max(40).optional(),
  ultimaInmersion: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Fecha inválida").optional(),
  talla: z.string().trim().max(10).optional(),
  notas: z.string().trim().max(500).optional(),
});

export async function agregarBuceadorAccion(reservaId: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await requireModulo("buceo", permiso("buceo", "reservar"));
  const p = buceadorSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => agregarBuceador(tx, s.tenantId, reservaId, {
    ...p.data, ultimaInmersion: p.data.ultimaInmersion || null, fichaMedicaOk: fd.get("fichaMedicaOk") === "on", exencionFirmada: fd.get("exencionFirmada") === "on",
  })));
  if (r && "error" in r) return { error: r.error };
  refrescar();
  return { ok: "Buceador agregado." };
}

export async function marcarBuceadorAccion(id: string, campo: "fichaMedicaOk" | "exencionFirmada", valor: boolean) {
  const s = await requireModulo("buceo", permiso("buceo", "reservar"));
  if (campo !== "fichaMedicaOk" && campo !== "exencionFirmada") throw new Error("Campo inválido");
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => actualizarBuceador(tx, id, { [campo]: valor })));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}

export async function eliminarBuceadorAccion(id: string) {
  const s = await requireModulo("buceo", permiso("buceo", "reservar"));
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => eliminarBuceador(tx, id)));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}

export async function asignarEquipoAccion(salidaId: string, buceadorId: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await requireModulo("buceo", permiso("buceo", "escribir"));
  const equipoId = String(fd.get("equipoId") ?? "");
  if (!equipoId) return { error: "Elige el equipo." };
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => asignarEquipo(tx, s.tenantId, { salidaId, buceadorId, equipoId })));
  if (r && "error" in r) return { error: r.error };
  refrescar();
  return { ok: "Equipo asignado." };
}

export async function quitarEquipoAccion(id: string) {
  const s = await requireModulo("buceo", permiso("buceo", "escribir"));
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => quitarEquipo(tx, id)));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}

const equipoSchema = z.object({
  tipo: z.enum(["CHALECO", "REGULADOR", "TRAJE", "ALETAS", "MASCARA", "TANQUE", "OTRO"]),
  codigo: z.string().trim().min(1, "Escribe el código del equipo").max(30),
  talla: z.string().trim().max(10).optional(),
  descripcion: z.string().trim().max(200).optional(),
  mezcla: z.string().trim().max(30).optional(),
  proximaRevision: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Fecha inválida").optional(),
  notas: z.string().trim().max(500).optional(),
});

export async function guardarEquipoAccion(id: string | null, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await requireModulo("buceo", permiso("buceo", "escribir"));
  const p = equipoSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => guardarEquipo(tx, s.tenantId, id, { ...p.data, proximaRevision: p.data.proximaRevision || null })));
  if (r && "error" in r) return { error: r.error };
  refrescar();
  return { ok: id ? "Equipo actualizado." : "Equipo agregado." };
}

export async function estadoEquipoAccion(id: string, estado: "DISPONIBLE" | "MANTENIMIENTO" | "BAJA") {
  const s = await requireModulo("buceo", permiso("buceo", "escribir"));
  if (!["DISPONIBLE", "MANTENIMIENTO", "BAJA"].includes(estado)) throw new Error("Estado inválido");
  const r = await conErrores(() => withTenant(s.tenantId, (tx) => cambiarEstadoEquipo(tx, id, estado)));
  refrescar();
  return r && "error" in r ? r : { ok: true as const };
}
