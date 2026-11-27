import { z } from "zod";

/** Topes del chat público: cada mensaje cuesta dinero. */
export const MAX_PREGUNTAS = 8; // por conversación, en la pantalla
export const MAX_CARACTERES = 400; // por mensaje del visitante
export const MAX_MENSAJES = 20; // historial que se envía al modelo
export const POR_IP_AL_DIA = 40;
export const GLOBAL_AL_DIA = 800;

const Cuerpo = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).min(1).max(60),
});

export type Mensaje = { role: "user" | "assistant"; content: string };

/** Valida el historial que manda el navegador: recorta, empieza en una pregunta y termina en otra. null = petición inválida. */
export function leerMensajes(cuerpo: unknown): Mensaje[] | null {
  const r = Cuerpo.safeParse(cuerpo);
  if (!r.success) return null;
  const mensajes = r.data.messages
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, m.role === "user" ? MAX_CARACTERES : 1200) }))
    .filter((m) => m.content)
    .slice(-MAX_MENSAJES);
  while (mensajes[0]?.role === "assistant") mensajes.shift();
  return mensajes.at(-1)?.role === "user" ? mensajes : null;
}

export type Uso = { dia: string; ips: Map<string, number>; total: number };

/** Aparta un mensaje del cupo del día. El conteo vive en memoria de cada instancia (mejor esfuerzo):
 *  el tope real de gasto se pone en la consola de Anthropic. */
export function apartar(uso: Uso, ip: string, dia: string): boolean {
  if (uso.dia !== dia) Object.assign(uso, { dia, ips: new Map(), total: 0 });
  const mios = uso.ips.get(ip) ?? 0;
  if (uso.total >= GLOBAL_AL_DIA || mios >= POR_IP_AL_DIA) return false;
  uso.ips.set(ip, mios + 1);
  uso.total += 1;
  return true;
}
