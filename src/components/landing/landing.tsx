import { Instrument_Serif } from "next/font/google";
import Link from "next/link";
import type { CSSProperties } from "react";
import {
  Anchor, ArrowRight, BarChart3, Banknote, Boxes, Bus, CalendarClock, CalendarDays, Check, Compass, FileSpreadsheet, FileText, Fish, Landmark, Mail, MessageCircle, Phone, Percent, ShieldCheck, Ship, Smartphone, TrendingUp, UsersRound, Wallet, Waves, type LucideIcon,
} from "lucide-react";
import { LogoMarca } from "@/components/logo";
import { DIAS_PRUEBA } from "@/lib/suscripcion/prueba";
import { TASA_CARGO, TASA_IVA_SUSCRIPCION, desglosePlan } from "@/lib/stripe/suscripcion";
import { PLANES, PLANES_DE_PAGO } from "@/modules/registry";
import { dinero } from "@/lib/fechas";
import { MockProducto } from "./mock-producto";
import { Vitrina } from "./vitrina";
import { CONTACTO } from "./contacto";
import { Encabezado } from "./encabezado";
import { VideoFondo } from "./video-fondo";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

// Sobre el fondo navy el bote del logo pasa a blanco (la ola ya es azul pato)
const SOBRE_NAVY = { "--logo-bote": "#ffffff" } as CSSProperties;

const MODULOS: { icono: LucideIcon; titulo: string; texto: string }[] = [
  { icono: CalendarDays, titulo: "Calendario y reservas", texto: "Cada salida por embarcación, día y hora, sin traslapes, con pagos parciales y estados claros." },
  { icono: Ship, titulo: "Flota", texto: "Embarcaciones, tarifas, capacidad y bloqueos por mantenimiento." },
  { icono: UsersRound, titulo: "Equipo y tripulación", texto: "Asigna a quien sale en cada reserva, con su hora de llegada." },
  { icono: Compass, titulo: "Actividades", texto: "Experiencias por persona con cupo, reservas y cobros, ligadas a tu calendario." },
  { icono: Waves, titulo: "Buceo", texto: "Certificación y exención de cada buceador, y equipo y tanques bajo control." },
  { icono: Fish, titulo: "Pesca", texto: "Bitácora de capturas, especies, zonas y vedas en cada salida." },
  { icono: CalendarClock, titulo: "Horarios", texto: "Turnos, descansos y vacaciones; cada persona ve su semana en el celular." },
  { icono: Banknote, titulo: "Asistencia y nómina", texto: "Checada por ubicación y pagos de nómina calculados desde la asistencia." },
  { icono: Percent, titulo: "Comisiones", texto: "Reglas por vendedor o agencia, calculadas solas con cada venta." },
  { icono: Wallet, titulo: "Ingresos y gastos", texto: "Efectivo, bancos y tarjetas en pesos y dólares, con comprobantes por foto." },
  { icono: Landmark, titulo: "Conciliación bancaria", texto: "Importa tu estado de cuenta, concilia con sugerencias y cierra el mes." },
  { icono: Boxes, titulo: "Inventario", texto: "Insumos por bodega y embarcación, mermas, conteos y alertas de mínimo." },
  { icono: Bus, titulo: "Transporte", texto: "Traslados de tus clientes con unidad y chofer, su cobro y sus costos." },
  { icono: BarChart3, titulo: "Reportes", texto: "Ingresos, gastos, utilidad y rentabilidad por embarcación, en gráficas." },
  { icono: FileSpreadsheet, titulo: "Importación", texto: "Carga clientes, embarcaciones, tarifas y reservas desde Excel o CSV." },
  { icono: FileText, titulo: "Facturación · próximamente", texto: "CFDI de lo que cobras y facturas de proveedores ligadas a tus gastos." },
];

const PASOS = [
  { n: "1", titulo: `Crea tu cuenta`, texto: `${DIAS_PRUEBA} días con todo incluido, sin tarjeta y sin compromiso.` },
  { n: "2", titulo: "Configura tu operación", texto: "Da de alta tus embarcaciones, tarifas, equipo y cuentas, o impórtalos desde Excel." },
  { n: "3", titulo: "Opera y mide", texto: "Toma reservas, cobra, concilia y mira tu utilidad real por embarcación." },
];

const PREGUNTAS: { p: string; r: string }[] = [
  { p: "¿Necesito tarjeta para probar?", r: `No. Creas tu cuenta y tienes ${DIAS_PRUEBA} días con todos los módulos. Solo pagas si decides contratar un plan.` },
  { p: "¿Qué pasa cuando termina la prueba?", r: "Tus módulos se pausan y solo quedan el panel y la configuración para que elijas un plan. Tus datos no se borran: al contratar, todo sigue donde lo dejaste." },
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
    texto: "El calendario sabe qué barco sale, a qué hora, con quién y cuánto falta por cobrar. Rentas, actividades, buceo y pesca en la misma vista.",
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

export function Landing() {
  const planes = PLANES_DE_PAGO.map((id) => ({ id, def: PLANES[id], d: desglosePlan(PLANES[id].precioMxnMensual ?? 0) }));
  const sitio = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.fleetnautic.com").replace(/\/$/, "");
  // Datos estructurados: permiten que buscadores y herramientas que leen la URL la reconozcan como un producto con precio
  const datos = {
    "@context": "https://schema.org",
    "@type": ["Product", "SoftwareApplication"],
    name: "FleetNautic",
    description: "Software para operadores náuticos: reservas, flota, equipo, finanzas, inventario y transporte.",
    url: sitio,
    image: `${sitio}/opengraph-image`,
    brand: { "@type": "Brand", name: "FleetNautic" },
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: planes.map(({ def, d }) => ({
      "@type": "Offer", name: def.nombre, url: `${sitio}/registro`, priceCurrency: "MXN", price: (d.precioCentavos / 100).toFixed(2), availability: "https://schema.org/InStock",
    })),
  };
  return (
    <div className="scroll-smooth bg-background text-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />
      <Encabezado prueba={`Probar ${DIAS_PRUEBA} días gratis`} />

      <main>
        {/* Portada a pantalla completa */}
        <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-navy text-white">
          <VideoFondo prioridad conControl className="absolute inset-0" src="/media/v2/portada.mp4" poster="/media/v2/portada.jpg" movil={{ src: "/media/v2/portada-movil.mp4", poster: "/media/v2/portada-movil.jpg" }} />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy via-navy/15 to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy/45 via-navy/10 to-transparent" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-32 md:px-10 md:pb-24">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white [text-shadow:0_1px_8px_rgb(11_19_43/0.9)]">Charters · Tours · Pesca · Buceo</p>
            <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-[0.98] tracking-tight drop-shadow-sm md:text-7xl lg:text-8xl">Tu operación náutica, <em className={`${serif.className} font-normal italic text-pato`}>bajo control</em></h1>
            <p className="mt-6 max-w-xl text-base text-white/85 md:text-lg">Reservas, flota, equipo y finanzas en un solo sistema, hecho para quienes viven del mar.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/registro" className={`${boton} bg-pato text-navy hover:bg-white`}>Probar {DIAS_PRUEBA} días gratis <ArrowRight className="h-4 w-4" /></Link>
              <a href={CONTACTO.whatsapp} target="_blank" rel="noopener noreferrer" className={`${boton} border border-white/40 text-white backdrop-blur hover:bg-white/15`}><MessageCircle className="h-4 w-4" />Agenda una demostración</a>
            </div>
            <p className="mt-4 text-xs text-white/65">Sin tarjeta. Todos los módulos durante la prueba.</p>
          </div>
        </section>

        {/* El producto */}
        <section id="producto" className="scroll-mt-16 overflow-hidden bg-navy py-24 text-white">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <div className="mx-auto flex justify-center text-center"><Encabeza oscuro sobre="Un solo puente de mando" titulo="Deja las hojas de cálculo" acento="y los chats" texto="Cada área conectada con las demás: lo que se cobra en una reserva llega solo a tus ingresos, tu nómina y tus reportes." /></div>
            <div className="mt-14"><MockProducto /></div>
          </div>
        </section>

        {/* Tres momentos, con video */}
        <section className="bg-navy pb-24 text-white">
          <div className="mx-auto max-w-7xl space-y-20 px-5 md:space-y-28 md:px-10">
            {MOMENTOS.map((m, i) => (
              <article key={m.clip} className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <VideoFondo className={`relative aspect-[4/3] rounded-3xl shadow-2xl shadow-black/50 ring-1 ring-white/10 lg:col-span-7 lg:aspect-video ${i % 2 ? "lg:order-2" : ""}`} src={`/media/v2/${m.clip}.mp4`} poster={`/media/v2/${m.clip}.jpg`} alt={m.alt} />
                <div className="lg:col-span-5">
                  <Encabeza oscuro sobre={m.etiqueta} titulo={m.titulo} acento={m.acento} texto={m.texto} />
                  <ul className="mt-6 divide-y divide-white/10 border-y border-white/10 text-sm">
                    {m.puntos.map((p) => <li key={p} className="flex items-center gap-3 py-3"><Anchor className="h-4 w-4 shrink-0 text-pato" />{p}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Módulos */}
        <section id="modulos" className="scroll-mt-16 mx-auto max-w-7xl px-5 py-24 md:px-10">
          <Encabeza sobre="Todo en un solo lugar" titulo="Lo que tu operación" acento="necesita" />
          <ul className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {MODULOS.map(({ icono: Icono, titulo, texto }) => (
              <li key={titulo} className="bg-surface p-6 transition-colors hover:bg-brand-soft">
                <Icono className="h-6 w-6 text-brand" strokeWidth={1.5} />
                <h3 className="mt-5 font-semibold">{titulo}</h3>
                <p className="mt-1 text-sm text-muted">{texto}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Así se ve por dentro */}
        <section className="border-t border-line bg-surface/50 py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza sobre="Así se ve por dentro" titulo="Pensado para el" acento="día a día" texto="Una muestra de cómo se construye cada módulo, con datos de ejemplo." />
            <Vitrina />
          </div>
        </section>

        {/* Galería */}
        <section aria-label="Galería" className="grid grid-cols-2 gap-1 bg-navy lg:grid-cols-4">
          {[
            { src: "/media/v2/salida.jpg", alt: "Embarcaciones de pesca saliendo al amanecer" },
            { src: "/media/v2/proa.jpg", alt: "Yate de pesca navegando de frente" },
            { src: "/media/v2/bahia.jpg", alt: "Arco de Cabo San Lucas con embarcaciones" },
            { src: "/media/v2/yate.jpg", alt: "Yate en mar abierto" },
          ].map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f.src} src={f.src} alt={f.alt} loading="lazy" width={1600} height={900} className="aspect-[4/5] h-full w-full object-cover" />
          ))}
        </section>

        {/* Cómo empezar y por qué */}
        <section className="bg-navy py-24 text-white">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza oscuro sobre="Cómo empezar" titulo="En marcha" acento="en minutos" />
            <ol className="mt-12 grid gap-10 md:grid-cols-3">
              {PASOS.map((p) => (
                <li key={p.n} className="border-t border-white/20 pt-6">
                  <span className={`${serif.className} text-5xl italic text-pato`}>{p.n}</span>
                  <h3 className="mt-3 text-lg font-semibold">{p.titulo}</h3>
                  <p className="mt-1 text-sm text-slate-300">{p.texto}</p>
                </li>
              ))}
            </ol>
            <ul className="mt-20 grid gap-4 md:grid-cols-3">
              {[
                { i: TrendingUp, t: "Hecho para México", x: "Pesos y dólares, conciliación con tu banco y nómina con asistencia." },
                { i: ShieldCheck, t: "Tu información, solo tuya", x: "Cada empresa ve únicamente sus datos; el aislamiento está en la base de datos." },
                { i: Smartphone, t: "En tu bolsillo", x: "Instálala en tu celular desde el navegador: reservas, asistencia, horarios y traslados." },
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

        {/* Planes */}
        <section id="planes" className="scroll-mt-16 border-b border-line bg-surface py-24">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <Encabeza sobre="Planes" titulo="Elige el que" acento="crece contigo" texto={`Todos empiezan con ${DIAS_PRUEBA} días de prueba gratis. Precios mensuales en pesos mexicanos, más IVA.`} />
            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {planes.map(({ id, def, d }) => {
                const destacado = id === "GESTION";
                return (
                  <div key={id} className={`relative flex flex-col rounded-3xl border bg-background p-8 ${destacado ? "border-brand shadow-xl ring-1 ring-brand" : "border-line"}`}>
                    {destacado && <span className="absolute -top-3 left-6 rounded-full bg-brand px-3 py-0.5 text-xs font-semibold text-brand-fg">El más elegido</span>}
                    <h3 className="text-xl font-semibold">{def.nombre}</h3>
                    <p className="mt-1 text-sm text-muted">{def.resumen}</p>
                    <p className="mt-5"><span className="text-4xl font-semibold tracking-tight">{dinero(d.precioCentavos, "MXN")}</span> <span className="text-sm text-muted">MXN / mes + IVA</span></p>
                    <p className="mt-1 text-xs text-muted">Con el cargo por servicio de pago ({TASA_CARGO * 100} %) y el IVA ({TASA_IVA_SUSCRIPCION * 100} %): <strong className="text-foreground">{dinero(d.totalCentavos, "MXN")}</strong> al mes.</p>
                    <Link href="/registro" className={`${boton} mt-6 ${destacado ? "bg-brand text-brand-fg hover:opacity-90" : "border border-line hover:bg-brand-soft"}`}>Probar {DIAS_PRUEBA} días gratis</Link>
                    {def.incluye && <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted">Todo lo de {PLANES[def.incluye].nombre}, más:</p>}
                    <ul className={`space-y-2.5 text-sm ${def.incluye ? "mt-3" : "mt-6"}`}>
                      {def.caracteristicas.map((c) => <li key={c.etiqueta} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{c.etiqueta}{c.etiqueta === "Facturación" && <span className="text-muted">(próximamente)</span>}</li>)}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Preguntas */}
        <section id="preguntas" className="scroll-mt-16 mx-auto max-w-3xl px-5 py-24">
          <h2 className="text-center text-4xl font-semibold tracking-tight md:text-5xl">Preguntas <em className={`${serif.className} font-normal italic text-brand`}>frecuentes</em></h2>
          <div className="mt-10 divide-y divide-line rounded-xl border border-line bg-surface">
            {PREGUNTAS.map(({ p, r }) => (
              <details key={p} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                  {p}<span aria-hidden className="text-xl text-brand transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted">{r}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Cierre */}
        <section className="relative overflow-hidden bg-navy py-28 text-center text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/v2/flota.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-55" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-navy/40" />
          <div className="relative mx-auto max-w-3xl px-5">
            <h2 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">Pon tu flota en orden <em className={`${serif.className} whitespace-nowrap font-normal italic text-pato`}>esta semana</em></h2>
            <p className="mt-5 text-slate-200">Crea tu cuenta, da de alta tus embarcaciones y toma tu primera reserva hoy.</p>
            <Link href="/registro" className={`${boton} mt-8 bg-pato text-navy hover:bg-white`}>Probar {DIAS_PRUEBA} días gratis <ArrowRight className="h-4 w-4" /></Link>
            <p className="mt-10 text-sm text-slate-300">¿Dudas? Escríbenos o llámanos</p>
            <div className="mt-3 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href={CONTACTO.whatsapp} target="_blank" rel="noopener noreferrer" className={`${boton} border border-white/25 text-white hover:bg-white/10`}><MessageCircle className="h-4 w-4" />WhatsApp</a>
              <a href={CONTACTO.tel} className={`${boton} border border-white/25 text-white hover:bg-white/10`}><Phone className="h-4 w-4" />{CONTACTO.telefonoVisible}</a>
              <a href={`mailto:${CONTACTO.email}`} className={`${boton} border border-white/25 text-white hover:bg-white/10`}><Mail className="h-4 w-4" />{CONTACTO.email}</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-navy py-10 text-slate-400" style={SOBRE_NAVY}>
        <div className="mx-auto grid max-w-7xl gap-8 px-5 text-sm md:grid-cols-3 md:px-10">
          <div>
            <LogoMarca className="h-auto w-24" titulo="FleetNautic" />
            <p className="mt-3 max-w-xs">Software para operadores de charters, tours y renta de embarcaciones.</p>
          </div>
          <nav aria-label="Pie" className="flex flex-col gap-2">
            <Link href="/login" className="hover:text-white">Iniciar sesión</Link>
            <Link href="/registro" className="hover:text-white">Crear cuenta</Link>
            <Link href="/privacidad" className="hover:text-white">Aviso de privacidad</Link>
            <Link href="/terminos" className="hover:text-white">Términos y condiciones</Link>
          </nav>
          <address className="flex flex-col gap-2 not-italic">
            <a href={`mailto:${CONTACTO.email}`} className="hover:text-white">{CONTACTO.email}</a>
            <a href={CONTACTO.tel} className="hover:text-white">Llamadas: {CONTACTO.telefonoVisible}</a>
            <a href={CONTACTO.whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp: {CONTACTO.telefonoVisible}</a>
          </address>
        </div>
        <p className="mx-auto mt-8 max-w-7xl px-5 text-xs md:px-10">© {new Date().getFullYear()} FleetNautic</p>
      </footer>
    </div>
  );
}
