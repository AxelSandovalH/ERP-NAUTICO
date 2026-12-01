import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/client";
import { createClient } from "@/lib/supabase/server";
import type { RolUsuario } from "@prisma/client";
import { modulosEfectivos, type ModuloId } from "@/modules/registry";
import { diasRestantes, pruebaVencida } from "@/lib/suscripcion/prueba";
import { puede, type Permiso } from "@/modules/permisos";

export type Sesion = {
  usuarioId: string;
  nombre: string;
  /** Ruta de la foto de perfil en Storage (null si no tiene) */
  fotoRuta: string | null;
  email: string;
  rol: RolUsuario;
  tenantId: string;
  tenantNombre: string;
  moneda: string;
  zonaHoraria: string;
  estadoSuscripcion: "NINGUNA" | "ACTIVA" | "PAGO_PENDIENTE" | "CANCELADA";
  /** Plan Prueba: cuándo termina, si ya terminó y cuántos días quedan */
  prueba: { terminaEn: Date; vencida: boolean; diasRestantes: number } | null;
  modulos: ModuloId[];
};

/** Sesión actual: la firma del token de Supabase Auth se verifica aquí mismo (getClaims, con las claves públicas
 *  del proyecto en caché: sin viaje de red) y luego se resuelve el usuario/tenant en nuestra BD en una sola consulta,
 *  exigiendo que ambos estén activos. Eso corta el acceso de inmediato a quien se desactive; un token ya emitido
 *  de una cuenta borrada en Auth solo vale hasta que expira. Memoizada por request. */
export const getSesion = cache(async (): Promise<Sesion | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const supabaseId = data?.claims.sub;
  if (error || !supabaseId) return null;
  const u = await prisma.usuario.findUnique({ where: { supabaseId }, include: { tenant: true } });
  if (!u || !u.activo || !u.tenant.activo) return null;
  return {
    usuarioId: u.id,
    nombre: u.nombre,
    fotoRuta: u.fotoRuta,
    email: u.email,
    rol: u.rol,
    tenantId: u.tenantId,
    tenantNombre: u.tenant.nombre,
    moneda: u.tenant.moneda,
    zonaHoraria: u.tenant.zonaHoraria,
    // El plan es el tope: bajar de plan quita módulos aunque sigan marcados en la empresa
    modulos: modulosEfectivos(u.tenant.plan, u.tenant.modulos, u.tenant.estadoSuscripcion, pruebaVencida(u.tenant.plan, u.tenant.pruebaTerminaEn)),
    estadoSuscripcion: u.tenant.estadoSuscripcion,
    prueba: u.tenant.plan === "PRUEBA" && u.tenant.pruebaTerminaEn ? { terminaEn: u.tenant.pruebaTerminaEn, vencida: pruebaVencida(u.tenant.plan, u.tenant.pruebaTerminaEn), diasRestantes: diasRestantes(u.tenant.pruebaTerminaEn) } : null,
  };
});

export async function requireSesion(): Promise<Sesion> {
  const s = await getSesion();
  if (!s) redirect("/login");
  return s;
}

/** Exige sesión + módulo activo en el plan del tenant (+ permiso opcional). */
export async function requireModulo(modulo: ModuloId, permiso?: Permiso): Promise<Sesion> {
  const s = await requireSesion();
  if (!s.modulos.includes(modulo)) redirect("/dashboard?aviso=modulo-no-disponible");
  if (permiso && !puede(s.rol, permiso)) redirect("/dashboard?aviso=sin-permiso");
  return s;
}
