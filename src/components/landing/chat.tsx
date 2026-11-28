"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { MAX_CARACTERES, MAX_PREGUNTAS, type Mensaje } from "@/lib/chat/reglas";
import { responder, type Guiada } from "@/lib/chat/guiadas";
import { CONTACTO } from "./contacto";
import { useT } from "@/lib/i18n/client";

const SALUDO = "Hola, soy el asistente de FleetNautic. Puedo contarte qué hace el sistema y sus planes. ¿Qué operas: charters, tours o renta de embarcaciones?";
const SUGERENCIAS = ["¿Cuánto cuesta?", "¿Qué incluye cada plan?", "Quiero una demostración"];
const CLAVE = "chat-sitio:v1";

/** La conversación se guarda solo en esta pestaña. */
function recordar(): Mensaje[] {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
    if (Array.isArray(guardado) && guardado.length > 1) return guardado as Mensaje[];
  } catch { /* sin almacenamiento */ }
  return [{ role: "assistant", content: SALUDO }];
}

const IconoWa = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.5A9.9 9.9 0 1 0 12.04 2zm5.8 14.05c-.25.7-1.45 1.33-2 1.4-.52.08-1.17.1-1.9-.12-.44-.14-1-.33-1.73-.64-3.04-1.3-5-4.37-5.15-4.57-.15-.2-1.23-1.63-1.23-3.1s.78-2.2 1.05-2.5c.28-.3.6-.37.8-.37h.58c.18 0 .43-.07.67.52.25.6.85 2.07.92 2.22.08.15.13.33.03.52-.1.2-.15.32-.3.5-.15.17-.32.38-.45.5-.15.15-.3.3-.13.6.18.3.77 1.27 1.65 2.05 1.13 1 2.08 1.3 2.38 1.45.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.22.57.35.08.12.08.72-.17 1.4z" />
  </svg>
);

/** Botón flotante estilo WhatsApp que abre el chat con el asistente; siempre ofrece seguir en el WhatsApp.
 *  Usa la línea de diseño de QuickTurno (panel oscuro y violeta). */
export function Chat({ ia, guiadas }: { ia: boolean; guiadas: Guiada[] }) {
  const tr = useT();
  const [abierto, setAbierto] = useState(false);
  // Se lee al montar; no afecta lo que pinta el servidor porque el panel empieza cerrado
  const [mensajes, setMensajes] = useState<Mensaje[]>(() => (typeof window === "undefined" ? [{ role: "assistant", content: SALUDO }] : recordar()));
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [globo, setGlobo] = useState(false);
  const [enPie, setEnPie] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const usadas = mensajes.filter((m) => m.role === "user").length;
  // El tope solo existe con la IA, que es la que cuesta
  const terminado = ia && usadas >= MAX_PREGUNTAS;

  useEffect(() => {
    if (mensajes.length > 1) { try { sessionStorage.setItem(CLAVE, JSON.stringify(mensajes)); } catch { /* sin almacenamiento */ } }
  }, [mensajes]);

  useEffect(() => {
    try { if (sessionStorage.getItem("chat-globo")) return; } catch { /* idem */ }
    const t = setTimeout(() => setGlobo(true), 6000);
    return () => clearTimeout(t);
  }, []);
  function ocultarGlobo() { setGlobo(false); try { sessionStorage.setItem("chat-globo", "1"); } catch { /* idem */ } }

  // Cerrado, se aparta cuando se llega al pie para no taparlo
  useEffect(() => {
    const pie = document.querySelector("footer");
    if (!pie) return;
    const o = new IntersectionObserver(([e]) => setEnPie(e.isIntersecting), { threshold: 0.05 });
    o.observe(pie);
    return () => o.disconnect();
  }, []);

  useEffect(() => { caja.current?.scrollTo({ top: caja.current.scrollHeight }); }, [mensajes, ocupado, abierto]);
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [abierto]);

  async function enviar(crudo: string) {
    const content = crudo.trim();
    if (!content || ocupado || terminado) return;
    const siguientes: Mensaje[] = [...mensajes, { role: "user", content }];
    setMensajes(siguientes); setTexto(""); setOcupado(true); setAviso("");
    try {
      if (!ia) {
        await new Promise((listo) => setTimeout(listo, 500));
        setMensajes([...siguientes, { role: "assistant", content: responder(content, guiadas) }]);
        return;
      }
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: siguientes }) });
      if (r.status === 429) { setAviso(tr("El asistente llegó a su límite por hoy. Escríbenos por WhatsApp.")); return; }
      if (!r.ok) throw new Error("chat");
      const { reply } = (await r.json()) as { reply: string };
      setMensajes([...siguientes, { role: "assistant", content: reply }]);
    } catch { setAviso(tr("No pude responder ahora. Escríbenos por WhatsApp.")); }
    finally { setOcupado(false); }
  }

  const burbuja = "max-w-[85%] whitespace-pre-wrap break-words rounded-xl px-3.5 py-2.5 text-sm leading-relaxed";
  return (
    <div className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 flex flex-col items-end gap-3 transition-all duration-200 ${!abierto && enPie ? "pointer-events-none translate-y-3 opacity-0" : ""}`}>
      {abierto && (
        <div role="dialog" aria-label={tr("Asistente de FleetNautic")} className="flex max-h-[min(600px,calc(100dvh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-white/[0.16] bg-[#0c0c0c] text-left text-[#f2f2f2] shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
          <div className="flex items-center gap-3 border-b border-white/10 bg-[#111] py-3.5 pl-4 pr-2">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7c3aed]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/qt-logo.svg" alt="" width={18} height={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{tr("Asistente de FleetNautic")}</p>
              <p className="text-xs text-[#8e8e8e]">{tr("Con tecnología de ")}<a href="https://quickturno.app" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#c4b5fd] hover:underline">{tr("QuickTurno")}</a></p>
            </div>
            <button type="button" onClick={() => setAbierto(false)} aria-label={tr("Cerrar chat")} className="flex h-9 w-9 cursor-pointer items-center justify-center text-[#8e8e8e] hover:text-white"><X className="h-5 w-5" /></button>
          </div>
          <div ref={caja} aria-live="polite" className="flex min-h-[180px] flex-1 flex-col gap-2.5 overflow-y-auto p-4">
            {mensajes.map((m, i) => <div key={i} className={`${burbuja} ${m.role === "user" ? "self-end rounded-br-sm bg-[#5b21b6] text-[#f5f3ff]" : "self-start rounded-bl-sm bg-[#161616]"}`}>{m.role === "user" ? m.content : tr(m.content).replace("Gestión", tr("Gestión"))}</div>)}
            {ocupado && <div aria-label={tr("Escribiendo")} className={`${burbuja} flex gap-1 self-start bg-[#161616] py-4`}>{[0, 150, 300].map((d) => <i key={d} style={{ animationDelay: `${d}ms` }} className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c4b5fd] motion-reduce:animate-none" />)}</div>}
          </div>
          {(!ia || mensajes.length === 1) && !ocupado && (
            <div className={`flex shrink-0 gap-2 px-4 pb-3 ${mensajes.length === 1 ? "flex-wrap" : "overflow-x-auto"}`}>
              {SUGERENCIAS.map((s) => <button key={s} type="button" onClick={() => enviar(tr(s))} className="shrink-0 cursor-pointer rounded-full border border-white/[0.16] px-3.5 py-2 text-[13px] text-[#8e8e8e] hover:border-[#7c3aed] hover:text-[#ddd6fe]">{tr(s)}</button>)}
            </div>
          )}
          {(aviso || terminado) && <p role="status" className="px-4 py-1.5 text-[13px] text-[#8e8e8e]">{aviso || tr("Hasta aquí llega el asistente. Sigamos la conversación por WhatsApp.")}</p>}
          {!terminado && (
            <form onSubmit={(e) => { e.preventDefault(); enviar(texto); }} className="flex gap-2 border-t border-white/10 p-3">
              <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={tr("Escribe tu mensaje...")} aria-label={tr("Escribe tu mensaje")} maxLength={MAX_CARACTERES} disabled={ocupado} autoComplete="off"
                className="min-w-0 flex-1 rounded-[10px] border border-white/10 bg-[#070707] px-3.5 py-3 text-base outline-none placeholder:text-[#565656] focus:border-[#7c3aed]" />
              <button type="submit" disabled={ocupado || !texto.trim()} className="cursor-pointer rounded-[10px] bg-[#7c3aed] px-4 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-45">{tr("Enviar")}</button>
            </form>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-3 py-2.5">
            <a href={CONTACTO.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#25d366] px-3.5 py-2 text-[13px] font-bold text-[#052e16]"><IconoWa className="h-4 w-4" />{tr("Continuar en WhatsApp")}</a>
            {ia && !terminado && usadas > 0 && <small className="text-[11px] text-[#8e8e8e]">{MAX_PREGUNTAS - usadas === 1 ? tr("1 mensaje restante") : tr("{0} mensajes restantes", { 0: MAX_PREGUNTAS - usadas })}</small>}
          </div>
        </div>
      )}
      {!abierto && globo && (
        <div role="status" className="relative max-w-[250px] rounded-2xl rounded-br-sm bg-[#f2f2f2] py-3.5 pl-4 pr-9 text-[#0a0a0a] shadow-[0_8px_28px_rgba(0,0,0,0.4)]">
          <button type="button" onClick={ocultarGlobo} aria-label={tr("Cerrar aviso")} className="absolute right-1 top-1 flex h-7 w-7 cursor-pointer items-center justify-center text-[#777]"><X className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={() => { ocultarGlobo(); setAbierto(true); }} className="cursor-pointer text-left text-sm font-semibold leading-snug">{tr("¿Dudas sobre FleetNautic? Pregúntale al asistente")}</button>
        </div>
      )}
      <button type="button" onClick={() => { ocultarGlobo(); setAbierto(!abierto); }} aria-label={abierto ? tr("Cerrar chat") : tr("Abrir chat")} aria-expanded={abierto}
        className={`relative flex h-[58px] w-[58px] cursor-pointer items-center justify-center rounded-full text-white shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition-transform hover:scale-105 ${abierto ? "bg-[#1c1c1e]" : "animate-[saludo-chat_4s_ease-in-out_infinite] bg-[#25d366] motion-reduce:animate-none"}`}>
        {!abierto && [0, 1].map((i) => <span key={i} aria-hidden style={{ animationDelay: `${i}s` }} className="pointer-events-none absolute inset-0 animate-[pulso-chat_2s_ease-out_infinite_backwards] rounded-full border-[3px] border-[#25d366] motion-reduce:hidden" />)}
        {abierto ? <X className="h-7 w-7" /> : <IconoWa className="h-[30px] w-[30px]" />}
      </button>
    </div>
  );
}
