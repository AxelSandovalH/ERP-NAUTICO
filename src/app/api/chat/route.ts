import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { chatConIa } from "@/lib/chat/activo";
import { instrucciones } from "@/lib/chat/instrucciones";
import { apartar, leerMensajes, type Uso } from "@/lib/chat/reglas";
import { anthropic } from "@/lib/ia/cliente";

/** Chat público del sitio con IA. No toca la base de datos ni la sesión. Está apagado salvo que se ponga CHAT_IA=1, para no gastar la
 *  llave sin decidirlo. Variables: CHAT_IA, ANTHROPIC_API_KEY y CHAT_MODEL (opcional). Al encenderlo, mencionarlo en el aviso de privacidad. */
export const maxDuration = 30;

const MODELO = process.env.CHAT_MODEL || "claude-haiku-5-5";
const g = globalThis as unknown as { __usoChat?: Uso };

const error = (clave: string, status: number) => NextResponse.json({ error: clave }, { status });

export async function POST(req: Request) {
  if (!chatConIa()) return error("no-disponible", 503);

  // Solo se atiende a la propia página
  const origen = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origen || !URL.canParse(origen) || new URL(origen).host !== host) return error("origen", 403);

  const mensajes = leerMensajes(await req.json().catch(() => null));
  if (!mensajes) return error("peticion", 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconocida";
  g.__usoChat ??= { dia: "", ips: new Map(), total: 0 };
  if (!apartar(g.__usoChat, ip, new Date().toISOString().slice(0, 10))) return error("limite", 429);

  try {
    const r = await anthropic().messages.create(
      { model: MODELO, max_tokens: 1000, system: instrucciones(), messages: mensajes },
      { timeout: 25_000, maxRetries: 1 },
    );
    const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    if (r.stop_reason === "refusal" || !texto) return error("sin-respuesta", 502);
    return NextResponse.json({ reply: texto });
  } catch (e) {
    console.error("[chat] falló:", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return error("servicio", 502);
  }
}
