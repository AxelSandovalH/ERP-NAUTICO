import { CalendarCheck, CreditCard, ExternalLink, Globe, MessageCircle, Ship } from "lucide-react";
import { Aparece } from "./aparece";
import { CONTACTO } from "./contacto";
import { getT } from "@/lib/i18n/server";

const EJEMPLO = "https://book.papillonyachts.com/book";

const INCLUYE = [
  { icono: Globe, titulo: "Tu marca y tu dominio", texto: "Un sitio diseñado para tu operación, no una plantilla compartida." },
  { icono: Ship, titulo: "Tu flota en vitrina", texto: "Cada embarcación con foto, capacidad y depósito." },
  { icono: CalendarCheck, titulo: "Reserva por pasos", texto: "Tu cliente elige embarcación y fecha, deja sus datos y revisa antes de enviar." },
  { icono: CreditCard, titulo: "Depósito en línea", texto: "La reserva se aparta con el depósito que tú definas." },
];

/** Servicio aparte de los planes: sitio web con motor de reservas hecho a la medida, con un ejemplo en operación. */
export async function SitioWeb({ boton }: { boton: string }) {
  const tr = await getT();
  const cotizar = `${CONTACTO.whatsapp.split("?")[0]}?text=${encodeURIComponent(tr("Hola, quiero cotizar un sitio web con motor de reservas."))}`;
  return (
    <Aparece className="mt-14 grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
      <figure className="lg:col-span-7">
        <a href={EJEMPLO} target="_blank" rel="noopener noreferrer" className="group block overflow-hidden rounded-2xl border border-line bg-white shadow-2xl transition-transform duration-500 hover:-translate-y-1 motion-reduce:transform-none">
          <span aria-hidden className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="ml-3 rounded-md bg-white px-3 py-0.5 text-[11px] text-slate-500">{tr("book.papillonyachts.com")}</span>
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/v2/ejemplo-book.jpg" alt={tr("Página de reservas de Papillon Yachts Rental, con sus yates disponibles")} loading="lazy" width={1600} height={1111} className="h-auto w-full" />
        </a>
        <figcaption className="mt-3 text-xs text-muted">{tr("Ejemplo en operación: motor de reservas de Papillon Yachts Rental, en Los Cabos.")}</figcaption>
      </figure>
      <div className="lg:col-span-5">
        <ul className="grid gap-8">
          {INCLUYE.map(({ icono: Icono, titulo, texto }) => (
            <li key={titulo} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Icono className="h-5 w-5" strokeWidth={1.5} /></span>
              <div>
                <h3 className="font-semibold">{tr(titulo)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{tr(texto)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <a href={cotizar} target="_blank" rel="noopener noreferrer" className={`${boton} bg-brand text-brand-fg hover:opacity-90`}><MessageCircle className="h-4 w-4" />{tr("Cotiza tu sitio")}</a>
          <a href={EJEMPLO} target="_blank" rel="noopener noreferrer" className={`${boton} border border-line hover:bg-brand-soft`}>{tr("Ver el ejemplo")}<ExternalLink className="h-4 w-4" /></a>
        </div>
        <p className="mt-4 text-xs text-muted">{tr("Servicio aparte de los planes de FleetNautic. Se cotiza según tu operación.")}</p>
      </div>
    </Aparece>
  );
}
