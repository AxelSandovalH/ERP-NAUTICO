import type { Tx } from "@/lib/db/tenant";
import { aIso } from "@/lib/fechas";
import { ErrorActividades } from "@/lib/actividades/servicio";
import { errorDeCaptura, errorDeEspecie, type DatosEspecie } from "./reglas";

// ─── especies ────────────────────────────────────────────────────────────────

export type EntradaEspecie = DatosEspecie & { nombreCientifico?: string; notas?: string };

export async function guardarEspecie(tx: Tx, tenantId: string, id: string | null, e: EntradaEspecie) {
  const err = errorDeEspecie(e);
  if (err) throw new ErrorActividades(err);
  const nombre = e.nombre.trim();
  if (await tx.especiePesca.findFirst({ where: { nombre, ...(id ? { id: { not: id } } : {}) }, select: { id: true } })) throw new ErrorActividades("Ya tienes una especie con ese nombre.");
  const datos = {
    nombre, nombreCientifico: e.nombreCientifico?.trim() || null, vedaDesdeMes: e.vedaDesdeMes ?? null, vedaHastaMes: e.vedaHastaMes ?? null,
    tallaMinimaCm: e.tallaMinimaCm ?? null, notas: e.notas?.trim() || null,
  };
  if (id) {
    if (!(await tx.especiePesca.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("La especie no existe.");
    return tx.especiePesca.update({ where: { id }, data: datos });
  }
  return tx.especiePesca.create({ data: { tenantId, ...datos } });
}

export async function alternarEspecie(tx: Tx, id: string, activa: boolean) {
  if (!(await tx.especiePesca.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("La especie no existe.");
  await tx.especiePesca.update({ where: { id }, data: { activa } });
}

// ─── zonas ───────────────────────────────────────────────────────────────────

export async function guardarZona(tx: Tx, tenantId: string, id: string | null, e: { nombre: string; descripcion?: string }) {
  const nombre = e.nombre.trim();
  if (nombre.length < 2) throw new ErrorActividades("Escribe el nombre de la zona.");
  if (await tx.zonaPesca.findFirst({ where: { nombre, ...(id ? { id: { not: id } } : {}) }, select: { id: true } })) throw new ErrorActividades("Ya tienes una zona con ese nombre.");
  const datos = { nombre, descripcion: e.descripcion?.trim() || null };
  if (id) {
    if (!(await tx.zonaPesca.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("La zona no existe.");
    return tx.zonaPesca.update({ where: { id }, data: datos });
  }
  return tx.zonaPesca.create({ data: { tenantId, ...datos } });
}

export async function alternarZona(tx: Tx, id: string, activa: boolean) {
  if (!(await tx.zonaPesca.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("La zona no existe.");
  await tx.zonaPesca.update({ where: { id }, data: { activa } });
}

// ─── capturas ────────────────────────────────────────────────────────────────

export type EntradaCaptura = { salidaId: string; reservaActividadId?: string | null; especieId: string; cantidad: number; pesoGramos?: number | null; tallaCm?: number | null; liberada: boolean; notas?: string };

export async function registrarCaptura(tx: Tx, tenantId: string, e: EntradaCaptura) {
  const sal = await tx.salidaActividad.findUnique({ where: { id: e.salidaId }, include: { actividad: { select: { tipo: true } } } });
  if (!sal) throw new ErrorActividades("La salida no existe.");
  if (sal.actividad.tipo !== "PESCA") throw new ErrorActividades("La salida no es de pesca.");
  if (sal.estado === "CANCELADA") throw new ErrorActividades("La salida está cancelada.");
  const esp = await tx.especiePesca.findUnique({ where: { id: e.especieId } });
  if (!esp) throw new ErrorActividades("La especie no existe.");
  const err = errorDeCaptura(e, esp, aIso(sal.fecha));
  if (err) throw new ErrorActividades(err);
  if (e.reservaActividadId) {
    const r = await tx.reservaActividad.findUnique({ where: { id: e.reservaActividadId }, select: { salidaId: true } });
    if (!r || r.salidaId !== sal.id) throw new ErrorActividades("La reserva no pertenece a esta salida.");
  }
  return tx.capturaPesca.create({
    data: {
      tenantId, salidaId: sal.id, reservaActividadId: e.reservaActividadId || null, especieId: esp.id, cantidad: e.cantidad,
      pesoGramos: e.pesoGramos ?? null, tallaCm: e.tallaCm ?? null, liberada: e.liberada, notas: e.notas?.trim() || null,
    },
  });
}

export async function eliminarCaptura(tx: Tx, id: string) {
  if (!(await tx.capturaPesca.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("La captura no existe.");
  await tx.capturaPesca.delete({ where: { id } });
}

export async function detallePesca(tx: Tx, salidaId: string) {
  // Secuencial: una transacción usa un solo cliente de pg
  const capturas = await tx.capturaPesca.findMany({ where: { salidaId }, orderBy: { registradaEn: "asc" }, include: { especie: true, reserva: { select: { cliente: { select: { nombre: true } } } } } });
  const especies = await tx.especiePesca.findMany({ where: { activa: true }, orderBy: { nombre: "asc" } });
  const reservas = await tx.reservaActividad.findMany({ where: { salidaId, estado: { not: "CANCELADA" } }, orderBy: { creadoEn: "asc" }, select: { id: true, cliente: { select: { nombre: true } } } });
  return { capturas, especies, reservas };
}
