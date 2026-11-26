import { afterAll, beforeAll, describe, expect, it } from "vitest";
import "dotenv/config";
import { prisma } from "@/lib/db/client";
import { withTenant } from "@/lib/db/tenant";
import { asegurarCategoriasBase } from "@/lib/finanzas/servicio";
import { leerFilas, type Entidad } from "@/lib/importar/plantillas";
import { importarEnEmpresa } from "@/lib/importar/servicio";

// Requiere Postgres local migrado (npm run test:db lo prepara).
const sfx = Math.random().toString(36).slice(2, 8);
let t = "", t2 = "";
beforeAll(async () => {
  t = (await prisma.tenant.create({ data: { nombre: "imp", slug: `imp-${sfx}`, moneda: "MXN" } })).id;
  t2 = (await prisma.tenant.create({ data: { nombre: "imq", slug: `imq-${sfx}`, moneda: "MXN" } })).id;
  await withTenant(t, async (tx) => {
    await asegurarCategoriasBase(tx, t);
    const caja = await tx.cuenta.create({ data: { tenantId: t, nombre: "Caja", tipo: "EFECTIVO", moneda: "MXN" } });
    await tx.configFinanzas.upsert({ where: { tenantId: t }, update: {}, create: { tenantId: t, cuentaEfectivoId: caja.id } });
  });
});
afterAll(async () => { await prisma.tenant.deleteMany({ where: { slug: { endsWith: sfx } } }); await prisma.$disconnect(); });

const correr = (entidad: Entidad, tabla: string[][], o: { simular?: boolean; conIngresos?: boolean; tenant?: string } = {}) =>
  importarEnEmpresa({ tenantId: o.tenant ?? t, conIngresos: o.conIngresos }, entidad, leerFilas(entidad, tabla).filas, !!o.simular);
const estados = (r: { estado: string }[]) => r.map((x) => x.estado);

const RES = ["Fecha", "Hora de inicio", "Embarcación", "Cliente", "Correo", "Pasajeros", "Tarifa", "Total", "Anticipo", "Método de pago", "Estado"];

describe("importación", () => {
  it("la vista previa no guarda nada; importar sí, y repetir no duplica", async () => {
    const tabla = [["Nombre", "Teléfono", "Correo"], ["Laura Gómez", "624 555 0100", "laura@example.com"], ["Laura G.", "", "LAURA@example.com"], ["", "1", ""]];
    expect(estados(await correr("clientes", tabla, { simular: true }))).toEqual(["nuevo", "omitido", "error"]);
    expect(await withTenant(t, (tx) => tx.cliente.count())).toBe(0);
    expect(estados(await correr("clientes", tabla))).toEqual(["nuevo", "omitido", "error"]);
    expect(estados(await correr("clientes", tabla))).toEqual(["omitido", "omitido", "error"]);
    expect(await withTenant(t, (tx) => tx.cliente.count())).toBe(1);
  });
  it("carga embarcaciones y tarifas, validando tipo y barco", async () => {
    expect(estados(await correr("embarcaciones", [["Nombre", "Tipo", "Capacidad"], ["Luna", "Catamarán", "10"], ["luna", "Yate", "4"], ["Sol", "Submarino", "4"]]))).toEqual(["nuevo", "omitido", "error"]);
    expect(estados(await correr("tarifas", [["Embarcación", "Nombre de la tarifa", "Horas", "Precio"], ["LUNA", "Tour 4 h", "4", "18,000"], ["Otra", "X", "1", "1"], ["Luna", "tour 4 h", "4", "1"]]))).toEqual(["nuevo", "error", "omitido"]);
    const x = await withTenant(t, (tx) => tx.tarifa.findFirstOrThrow());
    expect(x).toMatchObject({ duracionMin: 240, precioCentavos: 1_800_000 });
  });
  it("carga reservas: toma la tarifa, crea clientes, respeta traslapes y no deja filas a medias", async () => {
    const tabla = [RES,
      ["2031-03-15", "10:00", "Luna", "Laura Gómez", "laura@example.com", "8", "Tour 4 h", "", "5000", "Efectivo", ""],
      ["2031-03-15", "12:00", "Luna", "Pedro Nuevo", "", "2", "Tour 4 h", "", "", "", ""], // se empalma
      ["2031-03-16", "10:00", "Luna", "Ana Nueva", "", "50", "Tour 4 h", "", "", "", ""], // excede capacidad
      ["2031-03-17", "10:00", "Luna", "Beto", "", "2", "Tour 4 h", "100", "200", "Efectivo", ""], // anticipo mayor
      ["2031-03-15", "12:00", "Luna", "Carla", "", "2", "Tour 4 h", "", "", "", "Cancelada"],
    ];
    const previa = await correr("reservas", tabla, { simular: true });
    expect(estados(previa)).toEqual(["nuevo", "error", "error", "error", "nuevo"]);
    expect(previa[1].detalle).toMatch(/ya tiene una reserva/);
    expect(await withTenant(t, (tx) => tx.reserva.count())).toBe(0);

    expect(await correr("reservas", tabla)).toEqual(previa);
    const rs = await withTenant(t, (tx) => tx.reserva.findMany({ orderBy: { folio: "asc" }, include: { pagos: true, cliente: true } }));
    expect(rs.map((r) => [r.folio, r.estado, r.totalCentavos, r.finMin])).toEqual([[1, "CONFIRMADA", 1_800_000, 840], [2, "CANCELADA", 1_800_000, 960]]);
    expect(rs[0].pagos[0]).toMatchObject({ montoCentavos: 500_000, metodo: "EFECTIVO" });
    // Las filas con error no dejaron clientes sueltos
    expect(await withTenant(t, (tx) => tx.cliente.findMany({ orderBy: { nombre: "asc" }, select: { nombre: true } }))).toEqual([{ nombre: "Carla" }, { nombre: "Laura Gómez" }]);
    expect(await withTenant(t, (tx) => tx.ingreso.count())).toBe(0);
    expect(estados(await correr("reservas", tabla))).toEqual(["omitido", "error", "error", "error", "omitido"]);
  }, 30_000);
  it("con ingresos activados registra el anticipo en la cuenta, y falla la fila si no hay cuenta", async () => {
    const r = await correr("reservas", [RES,
      ["2031-04-01", "10:00", "Luna", "Dana", "", "2", "Tour 4 h", "", "1000", "Efectivo", ""],
      ["2031-04-02", "10:00", "Luna", "Eli", "", "2", "Tour 4 h", "", "1000", "Tarjeta", ""],
    ], { conIngresos: true });
    expect(estados(r)).toEqual(["nuevo", "error"]);
    expect(await withTenant(t, (tx) => tx.ingreso.count())).toBe(1);
    expect(await withTenant(t, (tx) => tx.pago.count({ where: { montoCentavos: 100_000 } }))).toBe(1);
  }, 30_000);
  it("una empresa no ve ni usa los datos de otra", async () => {
    expect(estados(await correr("tarifas", [["Embarcación", "Nombre de la tarifa", "Horas", "Precio"], ["Luna", "X", "1", "1"]], { tenant: t2 }))).toEqual(["error"]);
  });
});
