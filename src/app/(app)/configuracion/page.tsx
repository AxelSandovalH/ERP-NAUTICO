import { prisma } from "@/lib/db/client";
import { requireSesion } from "@/lib/auth/session";
import { puede } from "@/modules/permisos";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { MODULOS, MODULOS_POR_PLAN, PLANES, PLANES_DE_PAGO, esConstruido, type ModuloId } from "@/modules/registry";
import { dinero } from "@/lib/fechas";
import { ROLES } from "@/lib/etiquetas";
import { BotonLink, Campo, Card, Input, Insignia, PageHeader, Select, Tabla, Td, Th } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { alternarUsuario, crearUsuario, guardarModulos } from "./actions";
import { abrirPortalAccion, cambiarPlanAccion, iniciarSuscripcionAccion } from "./suscripcion-actions";
import { modulosQueSePierden } from "@/lib/stripe/cambio-plan";
import { esMejora, esPlanPago, type PlanPago } from "@/lib/stripe/suscripcion";
import { stripeConfigurado } from "@/lib/stripe/cliente";
import { diaLocal, fechaLarga } from "@/lib/fechas";
import { TASA_CARGO, TASA_IVA_SUSCRIPCION, desglosePlan } from "@/lib/stripe/suscripcion";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Configuración")} · FleetNautic` };
}

export default async function ConfiguracionPage({ searchParams }: { searchParams: Promise<{ pago?: string }> }) {
  const tr = await getT();
  const { pago } = await searchParams;
  const s = await requireSesion();
  if (!puede(s.rol, "usuarios:administrar")) redirect("/dashboard?aviso=sin-permiso");
  const [tenant, usuarios] = await Promise.all([
    prisma.tenant.findUniqueOrThrow({ where: { id: s.tenantId } }),
    prisma.usuario.findMany({ where: { tenantId: s.tenantId }, orderBy: { creadoEn: "asc" } }),
  ]);
  const incluidos = MODULOS_POR_PLAN[tenant.plan];
  const cobro = stripeConfigurado();
  const suscrita = tenant.estadoSuscripcion === "ACTIVA" || tenant.estadoSuscripcion === "PAGO_PENDIENTE";
  return (
    <>
      <PageHeader titulo={tr("Configuración")} sub={tr("Plan {0}", { 0: tr(PLANES[tenant.plan].nombre) })} acciones={(s.modulos.includes("flota") || s.modulos.includes("reservas")) && <BotonLink href="/configuracion/importar" variante="suave">{tr("Importar datos")}</BotonLink>} />

      <section className="mb-8">
        <h2 className="mb-1 font-semibold">{tr("Planes")}</h2>
        <p className="mb-4 text-sm text-muted">
          {tenant.plan === "PRUEBA" ? (s.prueba?.vencida ? tr("Tu prueba gratuita terminó: tus módulos están pausados hasta que elijas un plan.") : tr("Estás en la prueba gratuita, con todos los módulos disponibles.")) : tr("Tu plan actual es {0}.", { 0: tr(PLANES[tenant.plan].nombre) })}
          {!cobro && tr(" Para cambiar de plan, contacta a FleetNautic.")}
        </p>
        <div className="mb-4 rounded-lg border border-line bg-surface px-4 py-3 text-sm">
          <p className="font-medium">{tr("Tu suscripción: ")}{tenant.plan === "PRUEBA" ? tr("Periodo de prueba") : tr("Plan {0}", { 0: tr(PLANES[tenant.plan].nombre) })}</p>
          <p className="text-muted">
            {tenant.plan === "PRUEBA" && s.prueba ? (s.prueba.vencida ? tr("Terminó el {0}.", { 0: fechaLarga(diaLocal(s.prueba.terminaEn, s.zonaHoraria), tr.idioma) }) : tr("Termina el {0} ({1}).", { 0: fechaLarga(diaLocal(s.prueba.terminaEn, s.zonaHoraria), tr.idioma), 1: s.prueba.diasRestantes === 1 ? tr("queda 1 día") : tr("quedan {0} días", { 0: s.prueba.diasRestantes }) })) : tenant.estadoSuscripcion === "ACTIVA" ? tr("Activa, cobrada con tarjeta.") : tenant.estadoSuscripcion === "PAGO_PENDIENTE" ? tr("Con pago pendiente.") : tenant.estadoSuscripcion === "CANCELADA" ? tr("Cancelada.") : tenant.plan === "PRUEBA" ? tr("Sin cobro.") : tr("Asignada por FleetNautic, sin cobro.")}
          </p>
        </div>
        {pago === "ok" && <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">{tr("¡Gracias! Estamos confirmando tu pago; tu plan se activa en unos segundos (recarga la página si aún no lo ves).")}</p>}
        {pago === "cancelado" && <p className="mb-4 rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">{tr("No se realizó ningún cobro.")}</p>}
        {tenant.estadoSuscripcion === "PAGO_PENDIENTE" && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">{tr("No pudimos cobrar tu último pago. Actualiza tu método de pago para no perder el acceso.")}</p>}
        {tenant.estadoSuscripcion === "CANCELADA" && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{tr("Tu suscripción terminó. Tus datos se conservan; elige un plan para recuperar los módulos.")}</p>}
        {suscrita && tenant.suscripcionVenceEn && (
          <p className="mb-4 text-sm text-muted">{tenant.cancelaAlFinal ? tr("Tu suscripción termina el {0}.", { 0: fechaLarga(diaLocal(tenant.suscripcionVenceEn, s.zonaHoraria), tr.idioma) }) : tr("Se renueva el {0}.", { 0: fechaLarga(diaLocal(tenant.suscripcionVenceEn, s.zonaHoraria), tr.idioma) })}</p>
        )}
        {cobro && tenant.stripeCustomerId && (
          <div className="mb-4"><Formulario accion={abrirPortalAccion} enviar={tr("Administrar suscripción")} variante="suave"><span /></Formulario></div>
        )}
        <div className="grid gap-4 lg:grid-cols-3">
          {PLANES_DE_PAGO.map((id) => {
            const plan = PLANES[id];
            const actual = tenant.plan === id;
            return (
              <Card key={id} className={actual ? "border-brand ring-1 ring-brand" : ""}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold">{tr(plan.nombre)}</h3>
                  {actual && <Insignia tono="azul">{tr("Tu plan")}</Insignia>}
                </div>
                <p className="mt-1"><span className="text-2xl font-semibold">{dinero((plan.precioMxnMensual ?? 0) * 100, "MXN")}</span> <span className="text-sm text-muted">{tr("MXN / mes + IVA")}</span></p>
                {(() => { const d = desglosePlan(plan.precioMxnMensual ?? 0); return (
                  <p className="mt-1 text-xs text-muted">{tr("Se suma un cargo por servicio de pago de ")}{TASA_CARGO * 100} % ({dinero(d.cargoCentavos, "MXN")}{tr(") y el IVA de ")}{TASA_IVA_SUSCRIPCION * 100} % ({dinero(d.ivaCentavos, "MXN")}{tr("): total ")}<strong className="text-foreground">{dinero(d.totalCentavos, "MXN")}</strong>{tr(" al mes.")}</p>
                ); })()}
                <p className="mt-1 text-sm text-muted">{tr(plan.resumen)}</p>
                {plan.incluye && <p className="mt-3 text-xs font-medium">{tr("Incluye todo lo de ")}{tr(PLANES[plan.incluye].nombre)}{tr(", más:")}</p>}
                <ul className="mt-2 space-y-1.5 text-sm">
                  {plan.caracteristicas.map((c) => {
                    const listo = c.modulos.some(esConstruido);
                    return (
                      <li key={c.etiqueta} className="flex items-center gap-2">
                        {listo ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <Clock className="h-4 w-4 shrink-0 text-muted" />}
                        <span className={listo ? "" : "text-muted"}>{tr(c.etiqueta)}{!listo && tr(" · próximamente")}</span>
                      </li>
                    );
                  })}
                </ul>
                {cobro && tenant.estadoSuscripcion === "ACTIVA" && !!tenant.stripeSubscriptionId && !tenant.cancelaAlFinal && !actual && esPlanPago(tenant.plan) && (() => {
                  const hoy = tenant.plan as PlanPago, nuevo = id as PlanPago, sube = esMejora(hoy, nuevo), pierde = sube ? [] : modulosQueSePierden(hoy, nuevo), d = desglosePlan(plan.precioMxnMensual ?? 0);
                  const aviso = sube
                    ? tr("Cambiarás a {0} ahora. Se cobrará hoy la diferencia proporcional de lo que resta del mes y después pagarás {1} al mes (con cargo e IVA).", { 0: plan.nombre, 1: dinero(d.totalCentavos, "MXN") })
                    : tr("Cambiarás a {0} ahora.{1} La diferencia proporcional queda como saldo a favor en tu próxima factura y después pagarás {2} al mes (con cargo e IVA).", { 0: plan.nombre, 1: pierde.length ? tr(" Perderás el acceso a: {0} (tus datos se conservan).", { 0: pierde.join(", ") }) : "", 2: dinero(d.totalCentavos, "MXN") });
                  return <div className="mt-4"><BotonAccion variante={sube ? "primario" : "suave"} etiqueta={`${sube ? tr("Subir") : tr("Bajar")} a ${plan.nombre}`} confirmar={aviso} accion={cambiarPlanAccion.bind(null, id)} /></div>;
                })()}
                {cobro && !suscrita && (
                  <div className="mt-4"><Formulario accion={iniciarSuscripcionAccion.bind(null, id)} enviar={tr("Suscribirme a {0}", { 0: plan.nombre })}><span /></Formulario></div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 font-semibold">{tr("Módulos")}</h2>
          <p className="mb-4 text-sm text-muted">{tr("Activa o desactiva los módulos incluidos en tu plan. Los que dependen de otros se apagan solos.")}</p>
          <Formulario accion={guardarModulos}>
            <ul className="space-y-3">
              {(Object.values(MODULOS)).filter((m) => m.id !== "nucleo" && !m.implicito && !m.proximamente).map((m) => {
                const enPlan = incluidos.includes(m.id as ModuloId);
                return (
                  <li key={m.id}>
                    <label className={`flex items-start gap-3 text-sm ${enPlan ? "" : "opacity-50"}`}>
                      <input type="checkbox" name="modulo" value={m.id} defaultChecked={s.modulos.includes(m.id)} disabled={!enPlan} className="mt-1" />
                      <span>
                        <span className="font-medium">{tr(m.nombre)}</span>{!enPlan && <Insignia>{tr("No incluido en tu plan")}</Insignia>}
                        <span className="block text-muted">{tr(m.descripcion)}</span>
                        {m.requiere.filter((r) => !MODULOS[r].implicito).length > 0 && <span className="block text-xs text-muted">{tr("Requiere: ")}{m.requiere.filter((r) => !MODULOS[r].implicito).map((r) => tr(MODULOS[r].nombre)).join(", ")}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </Formulario>
        </Card>

        <Card>
          <h2 className="mb-4 font-semibold">{tr("Usuarios")}</h2>
          <Tabla>
            <thead><tr><Th>{tr("Nombre")}</Th><Th>{tr("Rol")}</Th><Th /></tr></thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <Td>{u.nombre}<span className="block text-xs text-muted">{u.email}</span></Td>
                  <Td>{tr(ROLES[u.rol])}{!u.activo && <> <Insignia tono="rojo">{tr("Inactivo")}</Insignia></>}</Td>
                  <Td>{u.id !== s.usuarioId && <BotonAccion accion={alternarUsuario.bind(null, u.id)} etiqueta={u.activo ? tr("Desactivar") : tr("Activar")} />}</Td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <h3 className="mb-3 mt-6 text-sm font-semibold">{tr("Agregar usuario")}</h3>
          <Formulario accion={crearUsuario} enviar={tr("Crear usuario")} className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta={tr("Nombre")}><Input name="nombre" required /></Campo>
            <Campo etiqueta={tr("Correo")}><Input name="email" type="email" required /></Campo>
            <Campo etiqueta={tr("Contraseña inicial")}><Input name="password" type="password" minLength={8} required /></Campo>
            <Campo etiqueta={tr("Rol")}><Select name="rol" defaultValue="VENDEDOR">{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
          </Formulario>
        </Card>
      </div>
    </>
  );
}
