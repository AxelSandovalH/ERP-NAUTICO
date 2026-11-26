import { siguienteFolio, withTenant, type Tx } from "@/lib/db/tenant";
import { aDate, hoyIso } from "@/lib/fechas";
import { ingresoDesdePago, ErrorFinanzas } from "@/lib/finanzas/servicio";
import { ErrorReserva, crearReservaTx } from "@/lib/reservas/crear";
import { ErrorFila, dineroDe, enteroDe, fechaDe, horaDe, normalizar, opcionDe, requerido, texto, type Entidad, type FilaLeida } from "./plantillas";

export type Contexto = {
  tenantId: string; usuarioId?: string; zonaHoraria?: string;
  /** Registrar los anticipos importados como ingresos en las cuentas (solo si ese dinero no está ya en el saldo inicial) */
  conIngresos?: boolean;
};
export type Resultado = { fila: number; estado: "nuevo" | "omitido" | "error"; detalle: string };

const TIPOS = { yate: "YATE", catamaran: "CATAMARAN", velero: "VELERO", lancha: "LANCHA", "moto acuatica": "MOTO_ACUATICA", moto_acuatica: "MOTO_ACUATICA", "jet ski": "MOTO_ACUATICA", panga: "PANGA" } as const;
const METODOS = { efectivo: "EFECTIVO", tarjeta: "TARJETA", transferencia: "TRANSFERENCIA", otro: "OTRO" } as const;
const ESTADOS = { pendiente: "PENDIENTE", confirmada: "CONFIRMADA", confirmado: "CONFIRMADA", completada: "COMPLETADA", completado: "COMPLETADA", cancelada: "CANCELADA", cancelado: "CANCELADA" } as const;
const ORIGENES = { directo: "DIRECTO", web: "WEB", agencia: "AGENCIA", concierge: "CONCIERGE" } as const;

const digitos = (t: string) => { const d = t.replace(/\D/g, ""); return d.length >= 8 ? d.slice(-10) : ""; };
function correoValido(v: string) {
  if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new ErrorFila(`Correo inválido: «${v}».`);
  return v;
}

type ClienteCorto = { id: string; nombre: string; email: string | null; telefono: string | null };
/** Mismo correo, o mismo teléfono con el mismo nombre. El nombre solo basta cuando a uno de los dos le faltan datos de contacto. */
function buscarCliente(lista: ClienteCorto[], c: { nombre: string; correo: string; telefono: string }) {
  const nombre = normalizar(c.nombre), correo = c.correo.toLowerCase(), tel = digitos(c.telefono);
  return (correo ? lista.find((x) => x.email?.toLowerCase() === correo) : undefined)
    ?? (tel ? lista.find((x) => digitos(x.telefono ?? "") === tel && normalizar(x.nombre) === nombre) : undefined)
    ?? lista.find((x) => normalizar(x.nombre) === nombre && ((!correo && !tel) || (!x.email && !x.telefono)));
}

type Fila = (f: FilaLeida) => Promise<Omit<Resultado, "fila">>;

async function clientes(tx: Tx, ctx: Contexto): Promise<Fila> {
  const lista: ClienteCorto[] = await tx.cliente.findMany({ select: { id: true, nombre: true, email: true, telefono: true } });
  return async ({ datos: d }) => {
    const c = { nombre: requerido(d, "nombre", "Nombre"), correo: correoValido(texto(d, "correo", "Correo")), telefono: texto(d, "telefono", "Teléfono", 40) };
    if (c.nombre.length < 2) throw new ErrorFila("El nombre es demasiado corto.");
    const notas = texto(d, "notas", "Notas", 2000);
    const ya = buscarCliente(lista, c);
    if (ya) return { estado: "omitido", detalle: `Ya existe: ${ya.nombre}.` };
    const n = await tx.cliente.create({ data: { tenantId: ctx.tenantId, nombre: c.nombre, email: c.correo || null, telefono: c.telefono || null, notas: notas || null }, select: { id: true, nombre: true, email: true, telefono: true } });
    lista.push(n);
    return { estado: "nuevo", detalle: n.nombre };
  };
}

async function embarcaciones(tx: Tx, ctx: Contexto): Promise<Fila> {
  const nombres = new Set((await tx.embarcacion.findMany({ select: { nombre: true } })).map((e) => normalizar(e.nombre)));
  return async ({ datos: d }) => {
    const nombre = requerido(d, "nombre", "Nombre", 80);
    if (nombre.length < 2) throw new ErrorFila("El nombre es demasiado corto.");
    const tipo = opcionDe(requerido(d, "tipo", "Tipo"), "Tipo", TIPOS);
    const capacidad = enteroDe(requerido(d, "capacidad", "Capacidad"), "Capacidad", 1, 500);
    const esloraPies = d.eslora ? enteroDe(d.eslora, "Eslora", 1, 500) : null;
    const notas = texto(d, "notas", "Notas", 2000);
    if (nombres.has(normalizar(nombre))) return { estado: "omitido", detalle: `Ya existe: ${nombre}.` };
    await tx.embarcacion.create({ data: { tenantId: ctx.tenantId, nombre, tipo, capacidad, esloraPies, notas: notas || null } });
    nombres.add(normalizar(nombre));
    return { estado: "nuevo", detalle: `${nombre} · ${capacidad} pasajeros` };
  };
}

async function flotaConTarifas(tx: Tx) {
  const flota = await tx.embarcacion.findMany({ select: { id: true, nombre: true, tarifas: { select: { id: true, nombre: true, duracionMin: true, precioCentavos: true } } } });
  const mapa = new Map(flota.map((e) => [normalizar(e.nombre), e]));
  return (nombre: string) => {
    const e = mapa.get(normalizar(nombre));
    if (!e) throw new ErrorFila(`No existe la embarcación «${nombre}». Impórtala primero.`);
    return e;
  };
}

async function tarifas(tx: Tx, ctx: Contexto): Promise<Fila> {
  const barco = await flotaConTarifas(tx);
  return async ({ datos: d }) => {
    const e = barco(requerido(d, "embarcacion", "Embarcación", 80));
    const nombre = requerido(d, "nombre", "Nombre de la tarifa", 80);
    const horas = Number(requerido(d, "horas", "Horas").replace(",", "."));
    if (!(horas >= 0.5 && horas <= 24)) throw new ErrorFila("Horas: escribe un número de 0.5 a 24.");
    const precioCentavos = dineroDe(requerido(d, "precio", "Precio"), "Precio");
    if (e.tarifas.some((t) => normalizar(t.nombre) === normalizar(nombre))) return { estado: "omitido", detalle: `${e.nombre} ya tiene la tarifa «${nombre}».` };
    const t = await tx.tarifa.create({ data: { tenantId: ctx.tenantId, embarcacionId: e.id, nombre, duracionMin: Math.round(horas * 60), precioCentavos }, select: { id: true, nombre: true, duracionMin: true, precioCentavos: true } });
    e.tarifas.push(t);
    return { estado: "nuevo", detalle: `${e.nombre} · ${nombre}` };
  };
}

async function reservas(tx: Tx, ctx: Contexto): Promise<Fila> {
  const barco = await flotaConTarifas(tx);
  const lista: ClienteCorto[] = await tx.cliente.findMany({ select: { id: true, nombre: true, email: true, telefono: true } });
  return async ({ datos: d }) => {
    const fecha = fechaDe(requerido(d, "fecha", "Fecha"));
    const e = barco(requerido(d, "embarcacion", "Embarcación", 80));
    const inicioMin = horaDe(requerido(d, "inicio", "Hora de inicio"), "Hora de inicio");
    const tarifa = d.tarifa ? e.tarifas.find((t) => normalizar(t.nombre) === normalizar(d.tarifa)) : undefined;
    if (d.tarifa && !tarifa) throw new ErrorFila(`${e.nombre} no tiene la tarifa «${d.tarifa}».`);
    if (!d.fin && !tarifa) throw new ErrorFila("Indica la hora de fin o una tarifa.");
    const finMin = d.fin ? horaDe(d.fin, "Hora de fin") : inicioMin + tarifa!.duracionMin;
    if (finMin <= inicioMin || finMin > 24 * 60) throw new ErrorFila("La hora de fin debe ser posterior a la de inicio, el mismo día.");
    const c = { nombre: requerido(d, "cliente", "Cliente"), correo: correoValido(texto(d, "correo", "Correo")), telefono: texto(d, "telefono", "Teléfono", 40) };
    const pax = enteroDe(requerido(d, "pasajeros", "Pasajeros"), "Pasajeros", 1, 500);
    if (!d.total && !tarifa) throw new ErrorFila("Indica el total o una tarifa.");
    const totalCentavos = d.total ? dineroDe(d.total, "Total") : tarifa!.precioCentavos;
    const anticipo = d.anticipo ? dineroDe(d.anticipo, "Anticipo") : 0;
    if (anticipo > totalCentavos) throw new ErrorFila("El anticipo es mayor que el total.");
    const metodo = opcionDe(d.metodo, "Método de pago", METODOS, anticipo ? undefined : "OTRO");
    const hoy = hoyIso(ctx.zonaHoraria);
    const fechaAnticipo = d.fechaAnticipo ? fechaDe(d.fechaAnticipo, "Fecha del anticipo") : hoy;
    if (anticipo && fechaAnticipo > hoy) throw new ErrorFila("La fecha del anticipo no puede ser futura.");
    const estado = opcionDe(d.estado, "Estado", ESTADOS, "CONFIRMADA");
    const origen = opcionDe(d.origen, "Origen", ORIGENES, "DIRECTO");
    const notas = texto(d, "notas", "Notas", 2000);

    let cliente = buscarCliente(lista, c);
    // Repetida: misma embarcación, fecha, hora y cliente (permite volver a subir el mismo archivo)
    if (cliente && (await tx.reserva.findFirst({ where: { embarcacionId: e.id, fecha: aDate(fecha), inicioMin, clienteId: cliente.id }, select: { id: true } })))
      return { estado: "omitido", detalle: `Ya existe la reserva de ${cliente.nombre} el ${fecha}.` };
    const creado = !cliente;
    cliente ??= await tx.cliente.create({ data: { tenantId: ctx.tenantId, nombre: c.nombre, email: c.correo || null, telefono: c.telefono || null }, select: { id: true, nombre: true, email: true, telefono: true } });

    const datos = { tenantId: ctx.tenantId, embarcacionId: e.id, clienteId: cliente.id, tarifaId: tarifa?.id ?? null, fecha, inicioMin, finMin, pax, origen, totalCentavos, notas, creadorId: ctx.usuarioId };
    let id: string;
    if (estado === "CANCELADA") {
      // Una cancelada es historia: no ocupa el barco ni se valida contra otras
      const { creadorId, ...resto } = datos;
      id = (await tx.reserva.create({ data: { ...resto, fecha: aDate(fecha), notas: notas || null, creadorId, estado, folio: await siguienteFolio(tx, ctx.tenantId) } })).id;
    } else {
      id = (await crearReservaTx(tx, datos)).id;
      if (estado !== "PENDIENTE") await tx.reserva.update({ where: { id }, data: { estado } });
    }
    if (anticipo) {
      const pago = await tx.pago.create({ data: { tenantId: ctx.tenantId, reservaId: id, montoCentavos: anticipo, metodo, referencia: "Importado", pagadoEn: new Date(`${fechaAnticipo}T18:00:00.000Z`) } });
      if (ctx.conIngresos && !(await ingresoDesdePago(tx, ctx.tenantId, pago.id)))
        throw new ErrorFila("No hay una cuenta para ese método de pago: configúrala en Cuentas → Preferencias.");
    }
    if (creado) lista.push(cliente);
    return { estado: "nuevo", detalle: `${fecha} · ${e.nombre} · ${cliente.nombre}${creado ? " (cliente nuevo)" : ""}` };
  };
}

const PREPARAR: Record<Entidad, (tx: Tx, ctx: Contexto) => Promise<Fila>> = { clientes, embarcaciones, tarifas, reservas };

/** Importa fila por fila dentro de la transacción. Cada fila va en su propio punto de guardado: una fila con error
 *  no deja nada a medias ni tumba las demás. Para la vista previa, quien llama deshace la transacción. */
export async function importar(tx: Tx, ctx: Contexto, entidad: Entidad, filas: FilaLeida[]): Promise<Resultado[]> {
  const procesar = await PREPARAR[entidad](tx, ctx);
  const resultados: Resultado[] = [];
  for (const f of filas) {
    await tx.$executeRawUnsafe("SAVEPOINT fila");
    try {
      const r = await procesar(f);
      await tx.$executeRawUnsafe("RELEASE SAVEPOINT fila");
      resultados.push({ fila: f.fila, ...r });
    } catch (e) {
      await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT fila");
      if (!(e instanceof ErrorFila || e instanceof ErrorReserva || e instanceof ErrorFinanzas)) console.error(`[importar] ${entidad}, fila ${f.fila}:`, e);
      const detalle = e instanceof ErrorFila || e instanceof ErrorReserva || e instanceof ErrorFinanzas ? e.message : "No se pudo guardar esta fila.";
      resultados.push({ fila: f.fila, estado: "error", detalle });
    }
  }
  return resultados;
}

class Deshacer { constructor(public resultados: Resultado[]) {} }

/** Ejecuta la importación en una transacción de la empresa. Con `simular` hace exactamente lo mismo y la deshace:
 *  así la vista previa coincide con lo que pasará al importar. */
export async function importarEnEmpresa(ctx: Contexto, entidad: Entidad, filas: FilaLeida[], simular: boolean): Promise<Resultado[]> {
  try {
    return await withTenant(ctx.tenantId, async (tx) => {
      const r = await importar(tx, ctx, entidad, filas);
      if (simular) throw new Deshacer(r);
      return r;
    }, { timeoutMs: 240_000 });
  } catch (e) {
    if (e instanceof Deshacer) return e.resultados;
    throw e;
  }
}
