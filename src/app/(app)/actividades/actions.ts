"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { pesosACentavos } from "@/lib/fechas";
import { ErrorFinanzas } from "@/lib/finanzas/servicio";
import { horaAMinutos } from "@/lib/reservas/disponibilidad";
import { borrarFoto, confirmarFoto, prepararFoto } from "@/lib/storage/fotos-servidor";
import {
  ErrorActividades, cambiarEstadoSalida, cambiarPaxReserva, cancelarReservaActividad, editarSalida, eliminarPagoActividad, exigirTipo, guardarActividad, programarSalida,
  registrarPagoActividad, reservarActividad,
} from "@/lib/actividades/servicio";
import { CONFIG, esModuloActividad, permiso, type AccionActividad, type ModuloActividad } from "@/lib/actividades/modulos";
import type { EstadoForm } from "@/components/formulario";

// Estas acciones sirven a los tres módulos (Actividades, Buceo y Pesca): cada página las enlaza con `.bind(null, modulo, …)`.
// El módulo manda sobre el permiso, el plan y el tipo de actividad que se puede tocar.
function acceso(m: ModuloActividad, a: AccionActividad) {
  if (!esModuloActividad(m)) throw new Error("Módulo inválido");
  return requireModulo(m, permiso(m, a));
}
// El calendario también muestra las salidas
const refrescar = (m: ModuloActividad) => { revalidatePath(CONFIG[m].base, "layout"); revalidatePath("/calendario", "layout"); };
const esperado = (e: unknown) => e instanceof ErrorActividades || e instanceof ErrorFinanzas;

async function conErrores<T>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try { return await fn(); } catch (e) {
    if (esperado(e)) return { error: (e as Error).message };
    throw e;
  }
}

const num = (v: string | undefined) => (v && v.trim() ? Number(v) : undefined);
const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

// ─── catálogo ────────────────────────────────────────────────────────────────

const actividadSchema = z.object({
  nombre: z.string().trim().min(2, "Escribe el nombre").max(80),
  descripcion: z.string().trim().max(1000).optional(),
  horas: z.string().min(1, "Indica la duración"),
  precio: z.string().min(1, "Indica el precio por persona"),
  cupo: z.string().min(1, "Indica el cupo"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido"),
  puntoEncuentro: z.string().trim().max(200).optional(),
  notas: z.string().trim().max(1000).optional(),
  nivelMinimo: z.enum(["", "SIN_CERTIFICACION", "OPEN_WATER", "ADVANCED", "RESCUE", "DIVEMASTER", "INSTRUCTOR"]).optional(),
  profundidadMaxM: z.string().optional(),
});

export async function guardarActividadAccion(m: ModuloActividad, id: string | null, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await acceso(m, "escribir");
  const p = actividadSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const precio = pesosACentavos(p.data.precio);
  if (precio === null) return { error: "Precio inválido." };
  const buceo = m === "buceo";
  let nuevoId: string | null = null;
  const r = await conErrores(async () => {
    const a = await withTenant(s.tenantId, (tx) => guardarActividad(tx, s.tenantId, id, {
      nombre: p.data.nombre, descripcion: p.data.descripcion, duracionMin: Math.round(Number(p.data.horas) * 60), precioCentavos: precio, cupo: Number(p.data.cupo),
      color: p.data.color, puntoEncuentro: p.data.puntoEncuentro, notas: p.data.notas, tipo: CONFIG[m].tipo,
      ...(buceo ? { nivelMinimo: p.data.nivelMinimo ? p.data.nivelMinimo : null, profundidadMaxM: num(p.data.profundidadMaxM) ?? null } : {}),
    }));
    nuevoId = a.id;
    refrescar(m);
    return { ok: "Guardado." } as EstadoForm;
  });
  if (!(r && "error" in r) && !id && nuevoId) redirect(`${CONFIG[m].base}/${nuevoId}`);
  return r;
}

export async function alternarActividadAccion(m: ModuloActividad, id: string, activa: boolean) {
  const s = await acceso(m, "escribir");
  const r = await conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => { await exigirTipo(tx, CONFIG[m].tipo, { actividadId: id }); await tx.actividad.update({ where: { id }, data: { activa } }); });
    return { ok: true };
  });
  if (!("error" in r)) refrescar(m);
  return r;
}

// ─── salidas ─────────────────────────────────────────────────────────────────

const salidaSchema = z.object({
  actividadId: z.string().min(1, "Elige la actividad"), fecha: fechaSchema, hora: z.string().min(1, "Indica la hora"),
  cupo: z.string().optional(), precio: z.string().optional(), embarcacionId: z.string().optional(), guiaId: z.string().optional(), zonaPescaId: z.string().optional(), notas: z.string().trim().max(500).optional(),
});

export async function programarSalidaAccion(m: ModuloActividad, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await acceso(m, "escribir");
  const p = salidaSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const inicioMin = horaAMinutos(p.data.hora);
  if (inicioMin === null) return { error: "Hora inválida." };
  const precio = p.data.precio?.trim() ? pesosACentavos(p.data.precio) : undefined;
  if (precio === null) return { error: "Precio inválido." };
  let nuevoId: string | null = null;
  const r = await conErrores(async () => {
    const sal = await withTenant(s.tenantId, async (tx) => {
      await exigirTipo(tx, CONFIG[m].tipo, { actividadId: p.data.actividadId });
      return programarSalida(tx, s.tenantId, {
        actividadId: p.data.actividadId, fecha: p.data.fecha, inicioMin, cupo: num(p.data.cupo), precioCentavos: precio,
        embarcacionId: p.data.embarcacionId || null, guiaId: p.data.guiaId || null, zonaPescaId: m === "pesca" ? p.data.zonaPescaId || null : null, notas: p.data.notas,
      });
    });
    nuevoId = sal.id;
    refrescar(m);
    return { ok: "Salida programada." } as EstadoForm;
  });
  if (!(r && "error" in r) && nuevoId) redirect(`${CONFIG[m].base}/salidas/${nuevoId}`);
  return r;
}

export async function editarSalidaAccion(m: ModuloActividad, id: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await acceso(m, "escribir");
  const p = salidaSchema.omit({ actividadId: true }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const inicioMin = horaAMinutos(p.data.hora);
  if (inicioMin === null) return { error: "Hora inválida." };
  const precio = p.data.precio?.trim() ? pesosACentavos(p.data.precio) : undefined;
  if (precio === null) return { error: "Precio inválido." };
  return conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => {
      await exigirTipo(tx, CONFIG[m].tipo, { salidaId: id });
      await editarSalida(tx, id, {
        fecha: p.data.fecha, inicioMin, cupo: num(p.data.cupo), precioCentavos: precio, embarcacionId: p.data.embarcacionId || null, guiaId: p.data.guiaId || null,
        ...(m === "pesca" ? { zonaPescaId: p.data.zonaPescaId || null } : {}), notas: p.data.notas ?? "",
      });
    });
    refrescar(m);
    return { ok: "Salida actualizada." } as EstadoForm;
  });
}

export async function estadoSalidaAccion(m: ModuloActividad, id: string, estado: "COMPLETADA" | "CANCELADA") {
  const s = await acceso(m, "escribir");
  const r = await conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => { await exigirTipo(tx, CONFIG[m].tipo, { salidaId: id }); await cambiarEstadoSalida(tx, id, estado); });
    return { ok: true };
  });
  if (!("error" in r)) refrescar(m);
  return r;
}

// ─── reservas ────────────────────────────────────────────────────────────────

const reservaSchema = z.object({
  clienteId: z.string().optional(), nombre: z.string().trim().max(120).optional(), telefono: z.string().trim().max(40).optional(),
  pax: z.string().min(1, "Indica cuántas personas"), origen: z.enum(["DIRECTO", "WEB", "AGENCIA", "CONCIERGE"]).default("DIRECTO"), notas: z.string().trim().max(500).optional(),
});

export async function reservarAccion(m: ModuloActividad, salidaId: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await acceso(m, "reservar");
  const p = reservaSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  return conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => {
      await exigirTipo(tx, CONFIG[m].tipo, { salidaId });
      await reservarActividad(tx, s.tenantId, {
        salidaId, pax: Number(p.data.pax), clienteId: p.data.clienteId || null, cliente: p.data.nombre ? { nombre: p.data.nombre, telefono: p.data.telefono } : undefined,
        origen: p.data.origen, notas: p.data.notas, creadorId: s.usuarioId,
      });
    });
    refrescar(m);
    return { ok: "Reserva creada." } as EstadoForm;
  });
}

export async function cambiarPaxAccion(m: ModuloActividad, reservaId: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await acceso(m, "reservar");
  const pax = Number(fd.get("pax"));
  return conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => { await exigirTipo(tx, CONFIG[m].tipo, { reservaId }); await cambiarPaxReserva(tx, reservaId, pax); });
    refrescar(m);
    return { ok: "Personas actualizadas." } as EstadoForm;
  });
}

export async function cancelarReservaAccion(m: ModuloActividad, reservaId: string) {
  const s = await acceso(m, "reservar");
  const r = await conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => { await exigirTipo(tx, CONFIG[m].tipo, { reservaId }); await cancelarReservaActividad(tx, reservaId); });
    return { ok: true };
  });
  if (!("error" in r)) refrescar(m);
  return r;
}

// ─── cobros ──────────────────────────────────────────────────────────────────

const pagoSchema = z.object({ monto: z.string().min(1, "Indica el monto"), metodo: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA", "OTRO"]), referencia: z.string().trim().max(120).optional() });

export async function pagoAccion(m: ModuloActividad, reservaId: string, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const s = await acceso(m, "cobrar");
  const p = pagoSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const monto = pesosACentavos(p.data.monto);
  if (monto === null) return { error: "Monto inválido." };
  return conErrores(async () => {
    const r = await withTenant(s.tenantId, async (tx) => {
      await exigirTipo(tx, CONFIG[m].tipo, { reservaId });
      return registrarPagoActividad(tx, s.tenantId, { reservaId, montoCentavos: monto, metodo: p.data.metodo, referencia: p.data.referencia });
    });
    refrescar(m);
    revalidatePath("/ingresos", "layout");
    return { ok: r.ingresoCreado ? "Pago registrado." : "Pago registrado, pero no se creó el ingreso: configura la cuenta de ese método en Cuentas." } as EstadoForm;
  });
}

export async function eliminarPagoAccion(m: ModuloActividad, pagoId: string) {
  const s = await acceso(m, "cobrar");
  const r = await conErrores(async () => {
    await withTenant(s.tenantId, async (tx) => { await exigirTipo(tx, CONFIG[m].tipo, { pagoId }); await eliminarPagoActividad(tx, pagoId, s.usuarioId); });
    return { ok: true };
  });
  if (!("error" in r)) { refrescar(m); revalidatePath("/ingresos", "layout"); }
  return r;
}

// ─── foto de la actividad ────────────────────────────────────────────────────

export async function prepararFotoActividadAccion(m: ModuloActividad, id: string, a: { mime: string; tamano: number }): Promise<{ error: string } | { ruta: string; token: string }> {
  const s = await acceso(m, "escribir");
  const existe = await withTenant(s.tenantId, (tx) => tx.actividad.findFirst({ where: { id, tipo: CONFIG[m].tipo }, select: { id: true } }));
  if (!existe) return { error: "La actividad no existe." };
  return prepararFoto(s.tenantId, id, a);
}

export async function confirmarFotoActividadAccion(m: ModuloActividad, id: string, ruta: string): Promise<{ error?: string; ok?: true }> {
  const s = await acceso(m, "escribir");
  const r = await confirmarFoto(s.tenantId, id, ruta, (nueva) => withTenant(s.tenantId, async (tx) => {
    const a = await tx.actividad.findFirst({ where: { id, tipo: CONFIG[m].tipo }, select: { fotoRuta: true } });
    if (!a) return undefined;
    await tx.actividad.update({ where: { id }, data: { fotoRuta: nueva } });
    return a.fotoRuta;
  }));
  refrescar(m);
  return r;
}

export async function quitarFotoActividadAccion(m: ModuloActividad, id: string): Promise<{ error?: string; ok?: true }> {
  const s = await acceso(m, "escribir");
  const anterior = await withTenant(s.tenantId, async (tx) => {
    const a = await tx.actividad.findFirst({ where: { id, tipo: CONFIG[m].tipo }, select: { fotoRuta: true } });
    if (!a) return undefined;
    await tx.actividad.update({ where: { id }, data: { fotoRuta: null } });
    return a.fotoRuta;
  });
  if (anterior === undefined) return { error: "La actividad no existe." };
  await borrarFoto(anterior);
  refrescar(m);
  return { ok: true };
}
