import { Instrument_Serif } from "next/font/google";
import Link from "next/link";
import type { CSSProperties } from "react";
import {
  Anchor, ArrowRight, CalendarDays, Check, Mail, MessageCircle, Phone, ShieldCheck, Smartphone, TrendingUp,
} from "lucide-react";
import { LogoMarca } from "@/components/logo";
import { TASA_CARGO, TASA_IVA_SUSCRIPCION, desglosePlan } from "@/lib/stripe/suscripcion";
import { PLANES, PLANES_DE_PAGO } from "@/modules/registry";
import { dinero } from "@/lib/fechas";
import { MockProducto } from "./mock-producto";
import { Vitrina } from "./vitrina";
import { CONTACTO } from "./contacto";
import { Encabezado } from "./encabezado";
import { VideoFondo } from "./video-fondo";
import { Modulos } from "./modulos";
import { Galeria } from "./galeria";
import { Preguntas } from "./preguntas";
import { Chat } from "./chat";
import { SitioWeb } from "./sitio-web";
import { AgendaDemo } from "./agenda-demo";
import { chatConIa } from "@/lib/chat/activo";
import { respuestasGuiadas } from "@/lib/chat/respuestas";
import { SITIO } from "@/lib/sitio";
import { getT } from "@/lib/i18n/server";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

// Sobre el fondo navy el bote del logo pasa a blanco (la ola ya es azul pato)
const SOBRE_NAVY = { "--logo-bote": "#ffffff" } as CSSProperties;

const PASOS = [
  { n: "1", titulo: "Agenda una demostración", texto: "Te mostramos el sistema y vemos qué necesita tu operación." },
  { n: "2", titulo: "Configura tu operación", texto: "Da de alta tus embarcaciones, tarifas, equipo y cuentas, y muy pronto podrás importarlos desde Excel (próximamente)." },
  { n: "3", titulo: "Opera y mide", texto: "Toma reservas, cobra, concilia y mira tu utilidad real por embarcación." },
];

const PREGUNTAS: { p: string; r: string }[] = [
  { p: "¿Cómo conozco el sistema?", r: "Agenda una demostración en línea y te lo mostramos con tu operación en mente." },
  { p: "¿Cómo se empieza?", r: "Cada plan incluye un arranque de implementación que se cotiza según la operación." },
  { p: "¿Puedo cambiar de plan después?", r: "Sí. Escríbenos y ajustamos tu plan; tus datos se conservan." },
  { p: "¿Cómo se cobra? ¿Llevan IVA los precios?", r: `Los precios son mensuales y no incluyen IVA. Se suma un cargo por servicio de pago de ${TASA_CARGO * 100} % y el IVA de ${TASA_IVA_SUSCRIPCION * 100} % sobre ambos. En cada plan ves el total exacto.` },
  { p: "¿Mis datos están seguros?", r: "Cada empresa solo ve su propia información: el aislamiento se aplica en la base de datos, no solo en la pantalla. Las contraseñas las gestiona un servicio de autenticación especializado." },
  { p: "¿Funciona en el celular?", r: "Sí. Se instala en tu teléfono desde el navegador y puedes tomar reservas, checar asistencia, ver tu horario y tus traslados." },
  { p: "¿Cómo funciona la facturación?", r: "La emisión de CFDI estará disponible próximamente a partir del plan Gestión. Pregúntanos por la fecha para tu empresa." },
];

const boton = "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-colors";

/** Tres momentos de la operación, cada uno con su propio video. */
const MOMENTOS = [
  { clip: "barco", alt: "Yate de pesca navegando visto desde el aire", etiqueta: "En el mar", titulo: "Cada salida,", acento: "sin traslapes",
    texto: "El calendario sabe qué barco sale, a qué hora, con quién y cuánto falta por cobrar. Rentas y actividades en la misma vista; buceo y pesca, próximamente.",
    puntos: ["Disponibilidad por embarcación, día y hora", "Anticipos y saldos en cada reserva", "Cupos por persona para experiencias"] },
  { clip: "flota", alt: "Flota de embarcaciones navegando en formación", etiqueta: "En el muelle", titulo: "Toda tu flota,", acento: "coordinada",
    texto: "Tripulación, horarios, traslados e inventario conectados con cada salida, para que nadie dependa de un chat.",
    puntos: ["Tripulación asignada y horarios publicados", "Traslados con unidad y chofer", "Insumos por barco con alertas de mínimo"] },
  { clip: "arco", alt: "Embarcaciones junto al Arco de Cabo San Lucas", etiqueta: "En la oficina", titulo: "Del muelle", acento: "al reporte",
    texto: "Lo que se cobra llega solo a tus ingresos. Gastos, comisiones, nómina y banco terminan en números que puedes defender.",
    puntos: ["Pesos y dólares por cuenta", "Comisiones y conciliación bancaria", "Rentabilidad por embarcación"] },
];

function Encabeza({ sobre, titulo, acento, texto, oscuro }: { sobre: string; titulo: string; acento: string; texto?: string; oscuro?: boolean }) {
  return (
    <div className="max-w-2xl">
      <p className={`text-xs font-semibold uppercase tracking-[0.22em] ${oscuro ? "text-pato" : "text-brand"}`}>{sobre}</p>
      <h2 className="mt-3 text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">{titulo} <em className={`${serif.className} inline-block font-normal italic ${oscuro ? "text-pato" : "text-brand"}`}>{acento}</em></h2>
      {texto && <p className={`mt-4 text-base md:text-lg ${oscuro ? "text-slate-300" : "text-muted"}`}>{texto}</p>}
    </div>
  );
}

export async function Landing() {
  const tr = await getT();
  const planes = PLANES_DE_PAGO.map((id) => ({ id, def: PLANES[id], d: desglosePlan(PLANES[id].precioMxnMensual ?? 0) }));
  const sitio = SITIO;
  // Datos estructurados: permiten que buscadores y herramientas que leen la URL la reconozcan como un producto con precio
  const datos = {
    "@context": "https://schema.org",
    "@type": ["Product", "SoftwareApplication"],
    name: "FleetNautic",
    description: tr("Software para operadores náuticos: reservas, flota, equipo, finanzas, inventario y transporte."),
    url: sitio,
    image: `${sitio}/opengraph-image.jpg`,
    brand: { "@type": "Brand", name: "FleetNautic" },
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: planes.map(({ def, d }) => ({
      "@type": "Offer", name: tr(def.nombre), url: `${sitio}/#planes`, priceCurrency: "MXN", price: (d.precioCentavos / 100).toFixed(2), availability: "https://schema.org/InStock",
    })),
  };
  return (
    <div className="scroll-smooth bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />
      <Encabezado demo={CONTACTO.demo} />

      <main>
        {/* Portada a pantalla completa */}
        <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-navy text-white">
          <VideoFondo prioridad className="absolute inset-0" src="/media/v2/portada.mp4" poster="/media/v2/portada.jpg" movil={{ src: "/media/v2/portada-movil.mp4", poster: "/media/v2/portada-movil.jpg" }} />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy via-navy/15 to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy/45 via-navy/10 to-transparent" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-32 md:px-10 md:pb-24">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white [text-shadow:0_1px_8px_rgb(11_19_43/0.9)]">{tr("Charters · Tours · Pesca y buceo (próximamente)")}</p>
            <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-[0.98] tracking-tight drop-shadow-sm md:text-7xl lg:text-8xl">{tr("Tu operación náutica, ")}<em className={`${serif.className} font-normal italic text-pato`}>{tr("bajo control")}</em></h1>
            <p className="mt-6 max-w-xl text-base text-white/85 md:text-lg">{tr("Reservas, flota, equipo y finanzas en un solo sistema, hecho para quienes viven del mar.")}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a data-demo href={CONTACTO.demo} target="_blank" rel="noopener noreferrer" className={`${boton} bg-pato text-navy hover:bg-white`}><CalendarDays className="h-4 w-4" />{tr("Agenda una demostración")}</a>
            </div>
          </div>
        </section>

        {/* El producto */}
        <section id="producto" className="scroll-mt-16 overflow-hidden bg-navy py-24 text-white">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <div className="mx-auto flex justify-center text-center"><Encabeza oscuro sobre={tr("Un solo puente de mando")} titulo={tr("Deja las hojas de cálculo")} acento={tr("y los chats")} texto={tr("Cada área conectada con las demás: lo que se cobra en una reserva llega solo a tus ingresos, tu nómina y tus reportes.")} /></div>
            <div className="mt-14"><MockProducto /></div>
          </div>
        </section>

        {/* Tres momentos, con video */}
        <section className="bg-navy pb-24 text-white">
          <div className="mx-auto max-w-7xl space-y-20 px-5 md:space-y-28 md:px-10">
            {MOMENTOS.map((m, i) => (
              <article key={m.clip} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <VideoFondo className={`relative aspect-[4/3] rounded-3xl shadow-2xl shadow-black/50 ring-1 ring-white/10 lg:col-span-7 lg:aspect-video ${i % 2 ? "lg:order-2" : ""}`} src={`/media/v2/${m.clip}.mp4`} poster={`/media/v2/${m.clip}.jpg`} alt={tr(m.alt)} />
                <div className="lg:col-span-5">
                  <Encabeza oscuro sobre={tr(m.etiqueta)} titulo={tr(m.titulo)} acento={tr(m.acento)} texto={tr(m.texto)} />
                  <ul className="mt-6 divide-y divide-white/10 border-y border-white/10 text-sm">
                    {m.puntos.map((p) => <li key={p} className="flex items-center gap-3 py-3"><Anchor className="h-4 w-4 shrink-0 text-pato" />{tr(p)}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Módulos */}
        <section id="modulos" className="scroll-mt-16 mx-auto max-w-7xl px-5 py-28 md:px-10 md:py-36">
          <Encabeza sobre={tr("Todo en un solo lugar")} titulo={tr("Lo que tu operación")} acento={tr("necesita")} />
          <Modulos serif={serif.className} />
        </section>

        {/* Así se ve por dentro */}
        <section className="border-t border-line bg-brand-soft/40 py-28 md:py-36">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza sobre={tr("Así se ve por dentro")} titulo={tr("Pensado para el")} acento={tr("día a día")} texto={tr("Una muestra de cómo se construye cada módulo, con datos de ejemplo.")} />
            <Vitrina />
          </div>
        </section>

        {/* Galería de fotos: se anima con el scroll */}
        <section aria-label={tr("Galería")} className="overflow-hidden bg-navy pb-10 pt-28 text-white md:pt-36">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza oscuro sobre={tr("Tu flota")} titulo={tr("Cada embarcación,")} acento={tr("en su lugar")} />
            <div className="mt-14"><Galeria /></div>
          </div>
        </section>

        {/* Cómo empezar y por qué */}
        <section className="bg-navy py-24 text-white">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza oscuro sobre={tr("Cómo empezar")} titulo={tr("En marcha")} acento={tr("paso a paso")} />
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {PASOS.map((p) => (
                <li key={p.n} className="border-t border-white/20 pt-6">
                  <span className={`${serif.className} text-5xl italic text-pato`}>{p.n}</span>
                  <h3 className="mt-3 text-lg font-semibold">{tr(p.titulo)}</h3>
                  <p className="mt-1 text-sm text-slate-300">{tr(p.texto)}</p>
                </li>
              ))}
            </ol>
            <ul className="mt-20 grid gap-4 md:grid-cols-3">
              {[
                { i: TrendingUp, t: tr("Hecho para México"), x: tr("Pesos y dólares, conciliación con tu banco y nómina con asistencia.") },
                { i: ShieldCheck, t: tr("Tu información, solo tuya"), x: tr("Cada empresa ve únicamente sus datos; el aislamiento está en la base de datos.") },
                { i: Smartphone, t: tr("En tu bolsillo"), x: tr("Instálala en tu celular desde el navegador: reservas, asistencia, horarios y traslados.") },
              ].map(({ i: I, t, x }) => (
                <li key={t} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                  <I className="h-6 w-6 text-pato" strokeWidth={1.5} />
                  <h3 className="mt-4 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-slate-300">{x}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Sitio web con motor de reservas, a la medida */}
        <section id="sitio-web" className="scroll-mt-16 mx-auto max-w-7xl px-5 py-28 md:px-10 md:py-36">
          <Encabeza sobre={tr("Sitio web a la medida")} titulo={tr("Tus reservas,")} acento={tr("desde tu propia página")} texto={tr("También creamos tu sitio web con motor de reservas, diseñado para tu operación.")} />
          <SitioWeb boton={boton} />
        </section>

        {/* Planes */}
        <section id="planes" className="scroll-mt-16 border-b border-line bg-surface py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza sobre={tr("Planes")} titulo={tr("Elige el que")} acento={tr("crece contigo")} texto={tr("Precios mensuales en pesos mexicanos, más IVA.")} />
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {planes.map(({ id, def, d }) => {
                const destacado = id === "GESTION";
                return (
                  <div key={id} className={`relative flex flex-col rounded-3xl border bg-background p-8 ${destacado ? "border-brand shadow-xl ring-1 ring-brand" : "border-line"}`}>
                    {destacado && <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-0.5 text-xs font-semibold text-brand-fg">{tr("El más elegido")}</span>}
                    <h3 className="text-xl font-semibold">{tr(def.nombre)}</h3>
                    <p className="mt-1 text-sm text-muted">{tr(def.resumen)}</p>
                    <p className="mt-5"><span className="text-4xl font-semibold tracking-tight">{dinero(d.precioCentavos, "MXN")}</span> <span className="text-sm text-muted">{tr("MXN / mes + IVA")}</span></p>
                    <p className="mt-1 text-xs text-muted">{tr("Con el cargo por servicio de pago (")}{TASA_CARGO * 100}{tr(" %) y el IVA (")}{TASA_IVA_SUSCRIPCION * 100} %): <strong className="text-foreground">{dinero(d.totalCentavos, "MXN")}</strong>{tr(" al mes.")}</p>
                    <a data-demo href={CONTACTO.demo} target="_blank" rel="noopener noreferrer" className={`${boton} mt-6 ${destacado ? "bg-brand text-brand-fg hover:opacity-90" : "border border-line hover:bg-brand-soft"}`}>{tr("Agenda una demostración")}</a>
                    {def.incluye && <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted">{tr("Todo lo de ")}{tr(PLANES[def.incluye].nombre)}{tr(", más:")}</p>}
                    <ul className={`space-y-2.5 text-sm ${def.incluye ? "mt-3" : "mt-6"}`}>
                      {def.caracteristicas.map((c) => <li key={c.etiqueta} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{tr(c.etiqueta)}{["Facturación", "Buceo", "Pesca"].includes(c.etiqueta) && <span className="text-muted">{tr("(próximamente)")}</span>}</li>)}
                    </ul>
                  </div>
                );
              })}
            </div>
            <p className="mt-8 text-center text-sm text-muted">{tr("Cada plan incluye un arranque de implementación que se cotiza según la operación.")}</p>
          </div>
        </section>

        {/* Preguntas */}
        <section id="preguntas" className="scroll-mt-16 mx-auto max-w-3xl px-5 py-24">
          <h2 className="text-center text-4xl font-semibold tracking-tight md:text-5xl">{tr("Preguntas ")}<em className={`${serif.className} font-normal italic text-brand`}>{tr("frecuentes")}</em></h2>
          <Preguntas preguntas={PREGUNTAS} />
        </section>

        {/* Cierre */}
        <section className="relative overflow-hidden bg-navy py-28 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/v2/bahia-cabo.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-55" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-navy/40" />
          <div className="relative mx-auto max-w-3xl px-5">
            <h2 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">{tr("Pon tu flota en orden ")}<em className={`${serif.className} whitespace-nowrap font-normal italic text-pato`}>{tr("con nosotros")}</em></h2>
            <p className="mt-5 text-slate-200">{tr("Agenda una demostración y vemos cómo se adapta a tu operación.")}</p>
            <a data-demo href={CONTACTO.demo} target="_blank" rel="noopener noreferrer" className={`${boton} mt-8 bg-pato text-navy hover:bg-white`}>{tr("Agenda una demostración ")}<ArrowRight className="h-4 w-4" /></a>
            <p className="mt-10 text-sm text-slate-300">{tr("¿Dudas? Escríbenos o llámanos")}</p>
            <div className="mt-3 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href={CONTACTO.whatsapp} target="_blank" rel="noopener noreferrer" className={`${boton} border border-white/25 text-white hover:bg-white/10`}><MessageCircle className="h-4 w-4" />{tr("WhatsApp")}</a>
              <a href={CONTACTO.tel} className={`${boton} border border-white/25 text-white hover:bg-white/10`}><Phone className="h-4 w-4" />{CONTACTO.telefonoVisible}</a>
              <a href={`mailto:${CONTACTO.email}`} className={`${boton} border border-white/25 text-white hover:bg-white/10`}><Mail className="h-4 w-4" />{CONTACTO.email}</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-navy py-10 text-slate-400" style={SOBRE_NAVY}>
        <div className="mx-auto grid max-w-7xl gap-8 px-5 text-sm md:grid-cols-3 md:px-10">
          <div>
            <LogoMarca className="h-auto w-24" titulo={tr("FleetNautic")} />
            <p className="mt-3 max-w-xs">{tr("Software para operadores de charters, tours y renta de embarcaciones.")}</p>
          </div>
          <nav aria-label={tr("Pie")} className="flex flex-col gap-2">
            <Link href="/login" className="hover:text-white">{tr("Iniciar sesión")}</Link>
            <Link href="/privacidad" className="hover:text-white">{tr("Aviso de privacidad")}</Link>
            <Link href="/terminos" className="hover:text-white">{tr("Términos y condiciones")}</Link>
          </nav>
          <address className="flex flex-col gap-2 not-italic">
            <a href={`mailto:${CONTACTO.email}`} className="hover:text-white">{CONTACTO.email}</a>
            <a href={CONTACTO.tel} className="hover:text-white">{tr("Llamadas: ")}{CONTACTO.telefonoVisible}</a>
            <a href={CONTACTO.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-white">{tr("WhatsApp: ")}{CONTACTO.telefonoVisible}</a>
          </address>
        </div>
        <p className="mx-auto mt-8 max-w-7xl px-5 text-xs md:px-10">© {new Date().getFullYear()} FleetNautic</p>
      </footer>
      <AgendaDemo />
      <Chat ia={chatConIa()} guiadas={respuestasGuiadas()} />
    </div>
  );
}
