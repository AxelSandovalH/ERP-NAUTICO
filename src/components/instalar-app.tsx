"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { useT } from "@/lib/i18n/client";

type Invitacion = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// El navegador ofrece instalar una sola vez y muy temprano: se guarda para cuando la persona lo pida desde el menú
let invitacion: Invitacion | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

/** Va en el layout raíz: registra el service worker y escucha si la app se puede instalar. */
export function RegistrarApp() {
  useEffect(() => {
    const antes = (e: Event) => { e.preventDefault(); invitacion = e as Invitacion; avisar(); };
    const despues = () => { invitacion = null; avisar(); };
    window.addEventListener("beforeinstallprompt", antes);
    window.addEventListener("appinstalled", despues);
    // En desarrollo no se registra, para no interferir con la recarga en caliente
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    return () => { window.removeEventListener("beforeinstallprompt", antes); window.removeEventListener("appinstalled", despues); };
  }, []);
  return null;
}

const entorno = () => {
  if (window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "instalada";
  // iPadOS se presenta como Mac, pero tiene pantalla táctil
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return "ios";
  return invitacion ? "ofrecida" : "manual";
};

/** Opción «Instalar app» del menú de la cuenta. No aparece si ya se está usando instalada. */
export function InstalarApp({ className }: { className: string }) {
  const tr = useT();
  const donde = useSyncExternalStore(suscribir, entorno, () => "instalada" as const);
  const [ayuda, setAyuda] = useState(false);
  if (donde === "instalada") return null;
  async function instalar() {
    if (!invitacion) { setAyuda((a) => !a); return; }
    const i = invitacion;
    invitacion = null;
    await i.prompt();
    await i.userChoice;
    avisar();
  }
  return (
    <>
      <button type="button" role="menuitem" onClick={instalar} className={className}><Download className="h-4 w-4 text-muted" />{tr("Instalar app")}</button>
      {ayuda && (
        <p role="status" className="px-3 pb-2 text-xs text-muted">
          {donde === "ios" ? tr("En Safari toca el botón Compartir y elige «Agregar a pantalla de inicio».") : tr("Abre el menú de tu navegador y elige «Instalar» o «Agregar a pantalla de inicio».")}
        </p>
      )}
    </>
  );
}
