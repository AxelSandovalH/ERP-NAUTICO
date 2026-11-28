import { BarChart3, Banknote, Boxes, Bus, CalendarClock, CalendarDays, Compass, FileSpreadsheet, FileText, Fish, Landmark, Percent, Ship, UsersRound, Wallet, Waves, type LucideIcon } from "lucide-react";
import { Aparece } from "./aparece";
import { getT } from "@/lib/i18n/server";

type Modulo = { icono: LucideIcon; titulo: string; texto: string };

const GRUPOS: { titulo: string; foto: string; alt: string; modulos: Modulo[] }[] = [
  {
    titulo: "Reservas y flota", foto: "/media/v2/erp-flota.jpg", alt: "Persona revisando la flota en una computadora, en su oficina",
    modulos: [
      { icono: CalendarDays, titulo: "Calendario y reservas", texto: "Cada salida por embarcación, día y hora, sin traslapes, con pagos parciales y estados claros." },
      { icono: Ship, titulo: "Flota", texto: "Embarcaciones, tarifas, capacidad y bloqueos por mantenimiento." },
      { icono: Bus, titulo: "Transporte", texto: "Traslados de tus clientes con unidad y chofer, su cobro y sus costos." },
    ],
  },
  {
    titulo: "Experiencias", foto: "/media/v2/erp-calendario.jpg", alt: "Calendario de salidas del día en una pantalla de la oficina",
    modulos: [
      { icono: Compass, titulo: "Actividades", texto: "Experiencias por persona con cupo, reservas y cobros, ligadas a tu calendario." },
      { icono: Waves, titulo: "Buceo · próximamente", texto: "Certificación y exención de cada buceador, y equipo y tanques bajo control." },
      { icono: Fish, titulo: "Pesca · próximamente", texto: "Bitácora de capturas, especies, zonas y vedas en cada salida." },
    ],
  },
  {
    titulo: "Tu equipo", foto: "/media/v2/erp-checador.jpg", alt: "Checador de asistencia con lector de tarjetas",
    modulos: [
      { icono: UsersRound, titulo: "Equipo y tripulación", texto: "Asigna a quien sale en cada reserva, con su hora de llegada." },
      { icono: CalendarClock, titulo: "Horarios", texto: "Turnos, descansos y vacaciones; cada persona ve su semana en el celular." },
      { icono: Banknote, titulo: "Asistencia y nómina", texto: "Checada por ubicación y pagos de nómina calculados desde la asistencia." },
      { icono: Percent, titulo: "Comisiones", texto: "Reglas por vendedor o agencia, calculadas solas con cada venta." },
    ],
  },
  {
    titulo: "Dinero y control", foto: "/media/v2/erp-reportes.jpg", alt: "Computadora con las gráficas del reporte mensual",
    modulos: [
      { icono: Wallet, titulo: "Ingresos y gastos", texto: "Efectivo, bancos y tarjetas en pesos y dólares, con comprobantes por foto." },
      { icono: Landmark, titulo: "Conciliación bancaria", texto: "Importa tu estado de cuenta, concilia con sugerencias y cierra el mes." },
      { icono: BarChart3, titulo: "Reportes", texto: "Ingresos, gastos, utilidad y rentabilidad por embarcación, en gráficas." },
      { icono: Boxes, titulo: "Inventario", texto: "Insumos por bodega y embarcación, mermas, conteos y alertas de mínimo." },
      { icono: FileSpreadsheet, titulo: "Importación · próximamente", texto: "Carga clientes, embarcaciones, tarifas y reservas desde Excel o CSV." },
      { icono: FileText, titulo: "Facturación · próximamente", texto: "CFDI de lo que cobras y facturas de proveedores ligadas a tus gastos." },
    ],
  },
];

/** Los módulos, agrupados por área: una foto grande por grupo y su lista al lado, alternando. */
export async function Modulos({ serif }: { serif: string }) {
  const tr = await getT();
  return (
    <div className="mt-16 space-y-24 md:mt-24 md:space-y-36">
      {GRUPOS.map((g, i) => (
        <Aparece key={g.titulo}>
          <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
            <figure className={i % 2 ? "lg:order-2" : ""}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.foto} alt={tr(g.alt)} loading="lazy" width={1200} height={900} className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />
              {/* Las fotos son de un sistema hecho a la medida, no de pantallas de FleetNautic: se dice tal cual */}
              <figcaption className="mt-3 text-xs text-muted">{tr("Sistema a la medida que desarrollamos, en operación en Los Cabos.")}</figcaption>
            </figure>
            <div>
              <h3 className={`${serif} text-4xl italic text-brand md:text-5xl`}>{tr(g.titulo)}</h3>
              <ul className={`mt-10 grid gap-9 ${g.modulos.length > 4 ? "sm:grid-cols-2 sm:gap-x-8" : ""}`}>
                {g.modulos.map(({ icono: Icono, titulo, texto }) => (
                  <li key={titulo} className="flex gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Icono className="h-5 w-5" strokeWidth={1.5} /></span>
                    <div>
                      <h4 className="font-semibold">{tr(titulo)}</h4>
                      <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">{tr(texto)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </Aparece>
      ))}
    </div>
  );
}
