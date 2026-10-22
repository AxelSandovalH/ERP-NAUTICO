import "dotenv/config";
import { prisma } from "../src/lib/db/client";
import { withTenant } from "../src/lib/db/tenant";
import { hoyIso, sumarDias } from "../src/lib/fechas";
import { ErrorActividades, guardarActividad, programarSalida, reservarActividad } from "../src/lib/actividades/servicio";
import { agregarBuceador, asignarEquipo, guardarEquipo } from "../src/lib/buceo/servicio";
import { guardarEspecie, guardarZona, registrarCaptura } from "../src/lib/pesca/servicio";

// Datos DEMO de Buceo y Pesca para una empresa. Uso: npx tsx prisma/seed-buceo-pesca.ts <slug-de-la-empresa>
// Idempotente por módulo: si ya hay actividades de ese tipo, no las vuelve a crear.
// Las vedas NO se precargan: cada operador captura las vigentes de su zona.
const BUCEO = [
  { nombre: "Bautizo de buceo", descripcion: "Primera inmersión con instructor, en aguas someras. No requiere certificación. Incluye equipo completo.", horas: 3, precio: 1400, cupo: 6, color: "#0891b2", hora: 9 * 60, nivel: "SIN_CERTIFICACION", prof: 12 },
  { nombre: "Inmersión de arrecife (2 tanques)", descripcion: "Dos inmersiones en arrecife con guía. Para buceadores certificados. Equipo disponible en renta.", horas: 4, precio: 1900, cupo: 10, color: "#2563eb", hora: 8 * 60, nivel: "OPEN_WATER", prof: 18 },
  { nombre: "Buceo profundo y pecio", descripcion: "Inmersión a un pecio hundido a profundidad. Requiere certificación Advanced y experiencia reciente.", horas: 4, precio: 2600, cupo: 8, color: "#4f46e5", hora: 7 * 60 + 30, nivel: "ADVANCED", prof: 30 },
] as const;
const PESCA = [
  { nombre: "Pesca de altura (media jornada)", descripcion: "Salida de 5 horas en busca de pelágicos. Capitán, carnada y equipo incluidos.", horas: 5, precio: 3200, cupo: 4, color: "#d97706", hora: 6 * 60 },
  { nombre: "Pesca costera", descripcion: "Pesca cerca de la costa, ideal para principiantes y familias.", horas: 3, precio: 1600, cupo: 6, color: "#65a30d", hora: 7 * 60 },
  { nombre: "Pesca de altura (día completo)", descripcion: "Jornada de 8 horas mar adentro con almuerzo a bordo.", horas: 8, precio: 5200, cupo: 4, color: "#b45309", hora: 5 * 60 + 30 },
] as const;
const EQUIPO = [
  ...["S", "M", "L", "XL"].flatMap((talla) => [{ tipo: "CHALECO", codigo: `BCD-${talla}1`, talla }, { tipo: "TRAJE", codigo: `TRJ-${talla}1`, talla }, { tipo: "ALETAS", codigo: `ALT-${talla}1`, talla }] as const),
  ...[1, 2, 3, 4].map((n) => ({ tipo: "REGULADOR", codigo: `REG-0${n}` }) as const),
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ tipo: "TANQUE", codigo: `TNQ-0${n}`, mezcla: n > 4 ? "Nitrox 32" : "Aire" }) as const),
];
const ESPECIES = [
  { nombre: "Dorado", nombreCientifico: "Coryphaena hippurus" }, { nombre: "Atún aleta amarilla", nombreCientifico: "Thunnus albacares" },
  { nombre: "Pez vela", nombreCientifico: "Istiophorus platypterus" }, { nombre: "Huachinango", nombreCientifico: "Lutjanus peru" }, { nombre: "Robalo", nombreCientifico: "Centropomus spp." },
];
const ZONAS = [["Banco de altura", "A 12 millas de la costa"], ["Bahía interior", "Aguas protegidas"], ["Arrecife norte", "Fondo rocoso"]];

const SEMILLA = 2027;
let estado = SEMILLA;
const rnd = () => { estado = (estado * 1664525 + 1013904223) % 4294967296; return estado / 4294967296; };
const NIVELES = ["OPEN_WATER", "ADVANCED", "RESCUE"] as const;

async function main() {
  const slug = process.argv[2];
  if (!slug) throw new Error("Indica la empresa: npx tsx prisma/seed-buceo-pesca.ts <slug>");
  const t = await prisma.tenant.findUnique({ where: { slug } });
  if (!t) throw new Error(`No existe la empresa "${slug}".`);
  const hoy = hoyIso(t.zonaHoraria);

  const base = await withTenant(t.id, async (tx) => {
    const flota = await tx.embarcacion.findMany({ where: { estado: "ACTIVA" } });
    let guias = await tx.tripulante.findMany({ where: { activo: true } });
    if (guias.length === 0) guias = [await tx.tripulante.create({ data: { tenantId: t.id, nombre: "Mario", apellido: "Ríos", rol: "GUIA" } })];
    let clientes = await tx.cliente.findMany({ take: 20 });
    if (clientes.length < 8) clientes = [...clientes, ...await Promise.all(["Laura Gómez", "John Miller", "Sophie Martin", "Carlos Herrera", "Ana Beltrán", "Mike Thompson", "Emma Wilson", "David Brown"].map((nombre) => tx.cliente.create({ data: { tenantId: t.id, nombre } })))];
    const hayBuceo = (await tx.actividad.count({ where: { tipo: "BUCEO" } })) > 0, hayPesca = (await tx.actividad.count({ where: { tipo: "PESCA" } })) > 0;
    const buceo = [], pesca = [];
    if (!hayBuceo) {
      for (const a of BUCEO) buceo.push(await guardarActividad(tx, t.id, null, { nombre: a.nombre, descripcion: a.descripcion, duracionMin: a.horas * 60, precioCentavos: a.precio * 100, cupo: a.cupo, color: a.color, puntoEncuentro: "Muelle de buceo", tipo: "BUCEO", nivelMinimo: a.nivel, profundidadMaxM: a.prof }));
      for (const e of EQUIPO) await guardarEquipo(tx, t.id, null, { ...e, proximaRevision: sumarDias(hoy, 60 + Math.floor(rnd() * 200)) });
    }
    if (!hayPesca) {
      for (const a of PESCA) pesca.push(await guardarActividad(tx, t.id, null, { nombre: a.nombre, descripcion: a.descripcion, duracionMin: a.horas * 60, precioCentavos: a.precio * 100, cupo: a.cupo, color: a.color, puntoEncuentro: "Muelle de pesca", tipo: "PESCA" }));
      for (const e of ESPECIES) await guardarEspecie(tx, t.id, null, e);
      for (const [nombre, descripcion] of ZONAS) await guardarZona(tx, t.id, null, { nombre, descripcion });
    }
    return { flota, guias, clientes, buceo, pesca, zonas: await tx.zonaPesca.findMany(), especies: await tx.especiePesca.findMany() };
  }, { timeoutMs: 60_000 });
  if (!base.buceo.length && !base.pesca.length) { console.log("La empresa ya tiene actividades de buceo y pesca: nada que hacer."); return; }

  let salidas = 0, omitidas = 0, reservas = 0, buceadores = 0, capturas = 0;
  const grupos = [
    { acts: base.buceo, def: BUCEO, barco: /lancha|catam|yate/i, pesca: false }, { acts: base.pesca, def: PESCA, barco: /lancha|marl|yate/i, pesca: true },
  ];
  for (let d = 0; d < 10; d++) {
    const fecha = sumarDias(hoy, d);
    for (const g of grupos) for (const [i, act] of g.acts.entries()) {
      if (rnd() > 0.55) continue;
      const def = g.def[i];
      const barco = base.flota.find((b) => g.barco.test(b.nombre)) ?? null;
      try {
        await withTenant(t.id, async (tx) => {
          const s = await programarSalida(tx, t.id, {
            actividadId: act.id, fecha, inicioMin: def.hora, cupo: barco ? Math.min(def.cupo, barco.capacidad) : def.cupo, embarcacionId: barco?.id, guiaId: base.guias[(d + i) % base.guias.length].id,
            zonaPescaId: g.pesca ? base.zonas[(d + i) % base.zonas.length]?.id : undefined,
          });
          salidas++;
          let objetivo = Math.round(s.cupo * (0.3 + rnd() * 0.6));
          while (objetivo > 0) {
            const pax = Math.min(objetivo, 1 + Math.floor(rnd() * 3));
            const r = await reservarActividad(tx, t.id, { salidaId: s.id, pax, clienteId: base.clientes[Math.floor(rnd() * base.clientes.length)].id, origen: (["DIRECTO", "WEB", "AGENCIA"] as const)[Math.floor(rnd() * 3)] });
            reservas++; objetivo -= pax;
            if (!g.pesca) {
              for (let k = 0; k < pax; k++) {
                if (rnd() < 0.2) continue; // algunos aún sin registrar
                const nombre = k === 0 ? (base.clientes.find((c) => c.id === r.clienteId)?.nombre ?? "Buceador") : `Acompañante ${k}`;
                const b = await agregarBuceador(tx, t.id, r.id, {
                  nombre, nivel: "nivel" in def && def.nivel === "SIN_CERTIFICACION" ? "SIN_CERTIFICACION" : NIVELES[Math.floor(rnd() * 3)], agencia: "PADI", fichaMedicaOk: rnd() < 0.8, exencionFirmada: rnd() < 0.7,
                });
                buceadores++;
                const libres = await tx.equipoBuceo.findMany({ where: { tipo: "REGULADOR", estado: "DISPONIBLE" } });
                for (const q of libres) { try { await asignarEquipo(tx, t.id, { salidaId: s.id, buceadorId: b.id, equipoId: q.id }); break; } catch (e) { if (!(e instanceof ErrorActividades)) throw e; } }
              }
            }
          }
          if (g.pesca && s.fecha) {
            for (const e of base.especies.slice(0, 2 + Math.floor(rnd() * 2))) {
              await registrarCaptura(tx, t.id, { salidaId: s.id, especieId: e.id, cantidad: 1 + Math.floor(rnd() * 3), pesoGramos: 2000 + Math.floor(rnd() * 12000), tallaCm: 55 + Math.floor(rnd() * 60), liberada: rnd() < 0.2 });
              capturas++;
            }
          }
        }, { timeoutMs: 60_000 });
      } catch (e) {
        if (e instanceof ErrorActividades) omitidas++; else throw e;
      }
    }
  }
  console.log(`Demo listo: ${base.buceo.length} actividades de buceo, ${base.pesca.length} de pesca, ${salidas} salidas (${omitidas} omitidas por empalmes), ${reservas} reservas, ${buceadores} buceadores, ${capturas} capturas.`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
