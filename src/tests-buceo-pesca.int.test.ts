import { afterAll, beforeAll, describe, expect, it } from "vitest";
import "dotenv/config";
import { prisma } from "@/lib/db/client";
import { withTenant } from "@/lib/db/tenant";
import { guardarActividad, programarSalida, reservarActividad } from "@/lib/actividades/servicio";
import { actualizarBuceador, agregarBuceador, asignarEquipo, detalleBuceo, guardarEquipo, cambiarEstadoEquipo } from "@/lib/buceo/servicio";
import { eliminarCaptura, guardarEspecie, registrarCaptura } from "@/lib/pesca/servicio";

// Requiere Postgres local migrado (npm run test:db lo prepara).
const sfx = Math.random().toString(36).slice(2, 8);
const F = "2031-07-10";
let t = "", t2 = "", buceo = "", pesca = "", general = "", cliente = "";

beforeAll(async () => {
  t = (await prisma.tenant.create({ data: { nombre: "bp", slug: `bp-${sfx}`, moneda: "MXN" } })).id;
  t2 = (await prisma.tenant.create({ data: { nombre: "bq", slug: `bq-${sfx}`, moneda: "MXN" } })).id;
  await withTenant(t, async (tx) => {
    cliente = (await tx.cliente.create({ data: { tenantId: t, nombre: "Laura" } })).id;
    buceo = (await guardarActividad(tx, t, null, { nombre: "Dos tanques", duracionMin: 240, precioCentavos: 150_000, cupo: 8, tipo: "BUCEO", nivelMinimo: "OPEN_WATER", profundidadMaxM: 30 })).id;
    pesca = (await guardarActividad(tx, t, null, { nombre: "Altura", duracionMin: 360, precioCentavos: 300_000, cupo: 6, tipo: "PESCA" })).id;
    general = (await guardarActividad(tx, t, null, { nombre: "Snorkel", duracionMin: 120, precioCentavos: 50_000, cupo: 10 })).id;
  });
});
afterAll(async () => { await prisma.tenant.deleteMany({ where: { slug: { endsWith: sfx } } }); await prisma.$disconnect(); });

const salida = (actividadId: string, inicioMin = 540) => withTenant(t, (tx) => programarSalida(tx, t, { actividadId, fecha: F, inicioMin }));

describe("buceo", () => {
  it("valida la profundidad y guarda el nivel mínimo", async () => {
    await expect(withTenant(t, (tx) => guardarActividad(tx, t, null, { nombre: "Profundo", duracionMin: 60, precioCentavos: 1, cupo: 4, tipo: "BUCEO", profundidadMaxM: 500 }))).rejects.toThrow(/profundidad/i);
    const a = await withTenant(t, (tx) => tx.actividad.findUnique({ where: { id: buceo } }));
    expect(a).toMatchObject({ tipo: "BUCEO", nivelMinimo: "OPEN_WATER", profundidadMaxM: 30 });
  });
  it("registra buceadores hasta el número de personas de la reserva", async () => {
    const s = await salida(buceo);
    const r = await withTenant(t, (tx) => reservarActividad(tx, t, { salidaId: s.id, pax: 2, clienteId: cliente }));
    const b = await withTenant(t, (tx) => agregarBuceador(tx, t, r.id, { nombre: "Laura", nivel: "ADVANCED", exencionFirmada: true }));
    expect(b.exencionFirmadaEn).not.toBeNull();
    await withTenant(t, (tx) => agregarBuceador(tx, t, r.id, { nombre: "Pedro", nivel: "OPEN_WATER" }));
    await expect(withTenant(t, (tx) => agregarBuceador(tx, t, r.id, { nombre: "Extra", nivel: "OPEN_WATER" }))).rejects.toThrow(/ya registraste/);
    const act = await withTenant(t, (tx) => actualizarBuceador(tx, b.id, { fichaMedicaOk: true }));
    expect(act.fichaMedicaOk).toBe(true);
  });
  it("asigna equipo: estado, revisión, duplicado por tipo y empalme entre salidas", async () => {
    const s1 = await salida(buceo, 480), s2 = await salida(buceo, 600);
    const r1 = await withTenant(t, (tx) => reservarActividad(tx, t, { salidaId: s1.id, pax: 1, clienteId: cliente }));
    const r2 = await withTenant(t, (tx) => reservarActividad(tx, t, { salidaId: s2.id, pax: 1, clienteId: cliente }));
    const b1 = await withTenant(t, (tx) => agregarBuceador(tx, t, r1.id, { nombre: "Ana", nivel: "OPEN_WATER" }));
    const b2 = await withTenant(t, (tx) => agregarBuceador(tx, t, r2.id, { nombre: "Beto", nivel: "OPEN_WATER" }));
    const reg = await withTenant(t, (tx) => guardarEquipo(tx, t, null, { tipo: "REGULADOR", codigo: `R-${sfx}` }));
    const vencido = await withTenant(t, (tx) => guardarEquipo(tx, t, null, { tipo: "TANQUE", codigo: `T-${sfx}`, proximaRevision: "2031-01-01" }));
    await expect(withTenant(t, (tx) => guardarEquipo(tx, t, null, { tipo: "REGULADOR", codigo: `R-${sfx}` }))).rejects.toThrow(/ese código/);
    await expect(withTenant(t, (tx) => asignarEquipo(tx, t, { salidaId: s1.id, buceadorId: b1.id, equipoId: vencido.id }))).rejects.toThrow(/vencida/);
    await withTenant(t, (tx) => asignarEquipo(tx, t, { salidaId: s1.id, buceadorId: b1.id, equipoId: reg.id }));
    await expect(withTenant(t, (tx) => asignarEquipo(tx, t, { salidaId: s2.id, buceadorId: b2.id, equipoId: reg.id }))).rejects.toThrow(/otra salida/); // 08:00–12:00 y 10:00 se empalman
  }, 20_000);
  it("no asigna equipo en mantenimiento y lo oculta de los libres", async () => {
    const s = await salida(buceo, 1000);
    const r = await withTenant(t, (tx) => reservarActividad(tx, t, { salidaId: s.id, pax: 1, clienteId: cliente }));
    const b = await withTenant(t, (tx) => agregarBuceador(tx, t, r.id, { nombre: "Cris", nivel: "OPEN_WATER" }));
    const q = await withTenant(t, (tx) => guardarEquipo(tx, t, null, { tipo: "MASCARA", codigo: `M-${sfx}` }));
    await withTenant(t, (tx) => cambiarEstadoEquipo(tx, q.id, "MANTENIMIENTO"));
    await expect(withTenant(t, (tx) => asignarEquipo(tx, t, { salidaId: s.id, buceadorId: b.id, equipoId: q.id }))).rejects.toThrow(/mantenimiento/);
    const d = await withTenant(t, (tx) => detalleBuceo(tx, s.id));
    expect(d?.equiposLibres.map((x) => x.id)).not.toContain(q.id);
  });
  it("el equipo de un tenant no es visible para otro (RLS)", async () => {
    expect(await withTenant(t2, (tx) => tx.equipoBuceo.count())).toBe(0);
  });
});

describe("pesca", () => {
  it("registra capturas, respeta veda y talla, y permite liberar", async () => {
    const s = await salida(pesca);
    const dorado = await withTenant(t, (tx) => guardarEspecie(tx, t, null, { nombre: `Dorado ${sfx}`, tallaMinimaCm: 60 }));
    const robalo = await withTenant(t, (tx) => guardarEspecie(tx, t, null, { nombre: `Robalo ${sfx}`, vedaDesdeMes: 6, vedaHastaMes: 8 }));
    await expect(withTenant(t, (tx) => guardarEspecie(tx, t, null, { nombre: `Dorado ${sfx}` }))).rejects.toThrow(/ese nombre/);
    const c = await withTenant(t, (tx) => registrarCaptura(tx, t, { salidaId: s.id, especieId: dorado.id, cantidad: 2, pesoGramos: 8000, tallaCm: 70, liberada: false }));
    expect(c.cantidad).toBe(2);
    await expect(withTenant(t, (tx) => registrarCaptura(tx, t, { salidaId: s.id, especieId: dorado.id, cantidad: 1, tallaCm: 40, liberada: false }))).rejects.toThrow(/talla mínima/);
    await expect(withTenant(t, (tx) => registrarCaptura(tx, t, { salidaId: s.id, especieId: robalo.id, cantidad: 1, liberada: false }))).rejects.toThrow(/veda/); // julio
    await expect(withTenant(t, (tx) => registrarCaptura(tx, t, { salidaId: s.id, especieId: robalo.id, cantidad: 1, liberada: true }))).resolves.toBeTruthy();
    await withTenant(t, (tx) => eliminarCaptura(tx, c.id));
    expect(await withTenant(t, (tx) => tx.capturaPesca.count({ where: { salidaId: s.id } }))).toBe(1);
  });
  it("solo registra capturas en salidas de pesca", async () => {
    const s = await salida(general);
    const e = await withTenant(t, (tx) => guardarEspecie(tx, t, null, { nombre: `Pargo ${sfx}` }));
    await expect(withTenant(t, (tx) => registrarCaptura(tx, t, { salidaId: s.id, especieId: e.id, cantidad: 1, liberada: false }))).rejects.toThrow(/no es de pesca/);
  });
});
