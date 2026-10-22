import type { TipoActividad } from "@prisma/client";
import type { Permiso } from "@/modules/permisos";

/** Actividades, Buceo y Pesca son módulos distintos (cada uno con su catálogo, sus salidas y sus planes)
 *  sobre el mismo motor de salidas, cupo y cobros. Cada uno solo ve las actividades de su tipo. */
export type ModuloActividad = "actividades" | "buceo" | "pesca";

export type ConfigModulo = {
  modulo: ModuloActividad;
  tipo: TipoActividad;
  base: string;
  titulo: string;
  /** "la actividad", "la inmersión"… para los textos */
  singular: string;
  plural: string;
  nueva: string;
  salidaPlural: string;
};

export const CONFIG: Record<ModuloActividad, ConfigModulo> = {
  actividades: { modulo: "actividades", tipo: "GENERAL", base: "/actividades", titulo: "Actividades", singular: "actividad", plural: "actividades", nueva: "Nueva actividad", salidaPlural: "Salidas" },
  buceo: { modulo: "buceo", tipo: "BUCEO", base: "/buceo", titulo: "Buceo", singular: "inmersión", plural: "inmersiones y cursos", nueva: "Nueva inmersión", salidaPlural: "Salidas de buceo" },
  pesca: { modulo: "pesca", tipo: "PESCA", base: "/pesca", titulo: "Pesca", singular: "salida de pesca", plural: "salidas de pesca", nueva: "Nueva salida de pesca", salidaPlural: "Salidas de pesca" },
};

export const esModuloActividad = (m: unknown): m is ModuloActividad => m === "actividades" || m === "buceo" || m === "pesca";

export type AccionActividad = "ver" | "escribir" | "reservar" | "cobrar";
export const permiso = (m: ModuloActividad, a: AccionActividad) => `${m}:${a}` as Permiso;
