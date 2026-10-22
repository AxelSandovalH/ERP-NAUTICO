import type { EstadoEquipoBuceo, NivelBuceo, TipoEquipoBuceo } from "@prisma/client";
import type { Tx } from "@/lib/db/tenant";
import { aDate, aIso, esIso } from "@/lib/fechas";
import { ErrorActividades } from "@/lib/actividades/servicio";
import { hayConflicto, minutosAHora } from "@/lib/reservas/disponibilidad";
import { NIVELES_BUCEO, TIPOS_EQUIPO, errorDeBuceador, revisionVencida } from "./reglas";

// ─── buceadores de una reserva ───────────────────────────────────────────────

export type EntradaBuceador = {
  nombre: string; nivel: NivelBuceo; agencia?: string; numeroCertificacion?: string; ultimaInmersion?: string | null;
  fichaMedicaOk?: boolean; exencionFirmada?: boolean; talla?: string; notas?: string;
};

function validarFecha(f: string | null | undefined) {
  if (f && !esIso(f)) throw new ErrorActividades("La fecha de la última inmersión es inválida.");
}

export async function agregarBuceador(tx: Tx, tenantId: string, reservaId: string, e: EntradaBuceador) {
  const r = await tx.reservaActividad.findUnique({ where: { id: reservaId }, include: { _count: { select: { buceadores: true } } } });
  if (!r) throw new ErrorActividades("La reserva no existe.");
  if (r.estado === "CANCELADA") throw new ErrorActividades("La reserva está cancelada.");
  const err = errorDeBuceador(e);
  if (err) throw new ErrorActividades(err);
  validarFecha(e.ultimaInmersion);
  if (r._count.buceadores >= r.pax) throw new ErrorActividades(`Esta reserva es de ${r.pax} ${r.pax === 1 ? "persona" : "personas"} y ya registraste a todos los buceadores.`);
  return tx.buceador.create({
    data: {
      tenantId, reservaActividadId: r.id, nombre: e.nombre.trim(), nivel: e.nivel, agencia: e.agencia?.trim() || null, numeroCertificacion: e.numeroCertificacion?.trim() || null,
      ultimaInmersion: e.ultimaInmersion ? aDate(e.ultimaInmersion) : null, fichaMedicaOk: !!e.fichaMedicaOk, exencionFirmada: !!e.exencionFirmada, exencionFirmadaEn: e.exencionFirmada ? new Date() : null,
      talla: e.talla?.trim() || null, notas: e.notas?.trim() || null,
    },
  });
}

export async function actualizarBuceador(tx: Tx, id: string, e: Partial<EntradaBuceador>) {
  const b = await tx.buceador.findUnique({ where: { id } });
  if (!b) throw new ErrorActividades("El buceador no existe.");
  const nombre = e.nombre ?? b.nombre, nivel = e.nivel ?? b.nivel;
  const err = errorDeBuceador({ nombre, nivel });
  if (err) throw new ErrorActividades(err);
  validarFecha(e.ultimaInmersion);
  const firmaAhora = e.exencionFirmada === true && !b.exencionFirmada;
  return tx.buceador.update({
    where: { id },
    data: {
      nombre: nombre.trim(), nivel,
      ...(e.agencia === undefined ? {} : { agencia: e.agencia.trim() || null }),
      ...(e.numeroCertificacion === undefined ? {} : { numeroCertificacion: e.numeroCertificacion.trim() || null }),
      ...(e.ultimaInmersion === undefined ? {} : { ultimaInmersion: e.ultimaInmersion ? aDate(e.ultimaInmersion) : null }),
      ...(e.fichaMedicaOk === undefined ? {} : { fichaMedicaOk: e.fichaMedicaOk }),
      ...(e.exencionFirmada === undefined ? {} : { exencionFirmada: e.exencionFirmada, exencionFirmadaEn: e.exencionFirmada ? (firmaAhora ? new Date() : b.exencionFirmadaEn) : null }),
      ...(e.talla === undefined ? {} : { talla: e.talla.trim() || null }),
      ...(e.notas === undefined ? {} : { notas: e.notas.trim() || null }),
    },
  });
}

export async function eliminarBuceador(tx: Tx, id: string) {
  if (!(await tx.buceador.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("El buceador no existe.");
  await tx.buceador.delete({ where: { id } });
}

// ─── inventario de equipo ────────────────────────────────────────────────────

export type EntradaEquipo = {
  tipo: TipoEquipoBuceo; codigo: string; talla?: string; descripcion?: string; mezcla?: string; estado?: EstadoEquipoBuceo; proximaRevision?: string | null; notas?: string;
};

export async function guardarEquipo(tx: Tx, tenantId: string, id: string | null, e: EntradaEquipo) {
  const codigo = e.codigo.trim();
  if (codigo.length < 1) throw new ErrorActividades("Escribe el código del equipo (el que tiene marcado).");
  if (!(e.tipo in TIPOS_EQUIPO)) throw new ErrorActividades("Tipo de equipo inválido.");
  if (e.proximaRevision && !esIso(e.proximaRevision)) throw new ErrorActividades("La fecha de la próxima revisión es inválida.");
  if (await tx.equipoBuceo.findFirst({ where: { codigo, ...(id ? { id: { not: id } } : {}) }, select: { id: true } })) throw new ErrorActividades("Ya tienes un equipo con ese código.");
  const datos = {
    tipo: e.tipo, codigo, talla: e.talla?.trim() || null, descripcion: e.descripcion?.trim() || null, mezcla: e.tipo === "TANQUE" ? e.mezcla?.trim() || null : null,
    proximaRevision: e.proximaRevision ? aDate(e.proximaRevision) : null, notas: e.notas?.trim() || null,
  };
  if (id) {
    if (!(await tx.equipoBuceo.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("El equipo no existe.");
    return tx.equipoBuceo.update({ where: { id }, data: { ...datos, ...(e.estado ? { estado: e.estado } : {}) } });
  }
  return tx.equipoBuceo.create({ data: { tenantId, ...datos, estado: e.estado ?? "DISPONIBLE" } });
}

export async function cambiarEstadoEquipo(tx: Tx, id: string, estado: EstadoEquipoBuceo) {
  if (!(await tx.equipoBuceo.findUnique({ where: { id }, select: { id: true } }))) throw new ErrorActividades("El equipo no existe.");
  return tx.equipoBuceo.update({ where: { id }, data: { estado } });
}

// ─── asignación de equipo a un buceador en una salida ────────────────────────

export async function asignarEquipo(tx: Tx, tenantId: string, e: { salidaId: string; buceadorId: string; equipoId: string }) {
  const b = await tx.buceador.findUnique({ where: { id: e.buceadorId }, include: { reserva: true, equipos: { include: { equipo: { select: { tipo: true } } } } } });
  if (!b || b.reserva.salidaId !== e.salidaId) throw new ErrorActividades("El buceador no pertenece a esta salida.");
  if (b.reserva.estado === "CANCELADA") throw new ErrorActividades("La reserva está cancelada.");
  const eq = await tx.equipoBuceo.findUnique({ where: { id: e.equipoId } });
  if (!eq) throw new ErrorActividades("El equipo no existe.");
  const sal = await tx.salidaActividad.findUnique({ where: { id: e.salidaId } });
  if (!sal) throw new ErrorActividades("La salida no existe.");
  const fecha = aIso(sal.fecha);
  if (eq.estado !== "DISPONIBLE") throw new ErrorActividades(`${eq.codigo} no está disponible (${eq.estado === "BAJA" ? "de baja" : "en mantenimiento"}).`);
  if (revisionVencida(eq.proximaRevision ? aIso(eq.proximaRevision) : null, fecha)) throw new ErrorActividades(`${eq.codigo} tiene la revisión vencida a la fecha de la salida (${aIso(eq.proximaRevision!)}).`);
  if (b.equipos.some((x) => x.equipo.tipo === eq.tipo)) throw new ErrorActividades(`${b.nombre} ya tiene ${TIPOS_EQUIPO[eq.tipo].toLowerCase()} asignado.`);
  // Una pieza no puede estar en dos salidas que se empalman ese día
  const otras = await tx.asignacionEquipoBuceo.findMany({
    where: { equipoId: eq.id, salida: { fecha: aDate(fecha), estado: { not: "CANCELADA" } } },
    include: { salida: { select: { id: true, inicioMin: true, finMin: true } }, buceador: { select: { nombre: true } } },
  });
  const choque = otras.find((x) => hayConflicto(sal, [x.salida]));
  if (choque) {
    throw new ErrorActividades(choque.salida.id === sal.id
      ? `${eq.codigo} ya está asignado a ${choque.buceador.nombre} en esta salida.`
      : `${eq.codigo} ya está en otra salida de ${minutosAHora(choque.salida.inicioMin)} a ${minutosAHora(choque.salida.finMin)} ese día.`);
  }
  return tx.asignacionEquipoBuceo.create({ data: { tenantId, salidaId: sal.id, buceadorId: b.id, equipoId: eq.id } });
}

export async function quitarEquipo(tx: Tx, asignacionId: string) {
  if (!(await tx.asignacionEquipoBuceo.findUnique({ where: { id: asignacionId }, select: { id: true } }))) throw new ErrorActividades("La asignación no existe.");
  await tx.asignacionEquipoBuceo.delete({ where: { id: asignacionId } });
}

// ─── consultas ───────────────────────────────────────────────────────────────

/** Buceadores y equipo de una salida, y el equipo que sigue libre para asignarle. */
export async function detalleBuceo(tx: Tx, salidaId: string) {
  const sal = await tx.salidaActividad.findUnique({ where: { id: salidaId } });
  if (!sal) return null;
  const fecha = aIso(sal.fecha);
  const reservas = await tx.reservaActividad.findMany({
    where: { salidaId, estado: { not: "CANCELADA" } }, orderBy: { creadoEn: "asc" },
    include: { cliente: { select: { nombre: true } }, buceadores: { orderBy: { creadoEn: "asc" }, include: { equipos: { include: { equipo: true } } } } },
  });
  const ocupadas = await tx.asignacionEquipoBuceo.findMany({
    where: { salida: { fecha: aDate(fecha), estado: { not: "CANCELADA" }, id: { not: salidaId } } },
    include: { salida: { select: { inicioMin: true, finMin: true } } },
  });
  const equipos = await tx.equipoBuceo.findMany({ where: { estado: "DISPONIBLE" }, orderBy: [{ tipo: "asc" }, { codigo: "asc" }] });
  const enEstaSalida = new Set(reservas.flatMap((r) => r.buceadores.flatMap((b) => b.equipos.map((x) => x.equipoId))));
  const libres = equipos.filter((q) =>
    !enEstaSalida.has(q.id) && !revisionVencida(q.proximaRevision ? aIso(q.proximaRevision) : null, fecha) &&
    !ocupadas.some((o) => o.equipoId === q.id && hayConflicto(sal, [o.salida])));
  return { reservas, equiposLibres: libres };
}

export const NIVELES = NIVELES_BUCEO;
