"use client";
import { AlertTriangle, ArrowLeftRight, Check, CheckCircle2, Clock, FileText, MapPin, Ship, UsersRound } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useT } from "@/lib/i18n/client";

/** Piezas estilizadas de la interfaz, dibujadas con HTML (sin capturas): imitan cómo está construido cada módulo con datos de ejemplo. */

const TONOS = { ok: "bg-emerald-100 text-emerald-700", aviso: "bg-amber-100 text-amber-700", marca: "bg-brand-soft text-brand" };
const Etiqueta = ({ tono, children }: { tono: keyof typeof TONOS; children: ReactNode }) => (
  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${TONOS[tono]}`}>{children}</span>
);

function Reserva() {
  const tr = useT();
  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 font-semibold"><Ship className="h-3.5 w-3.5 text-brand" />{tr("Catamarán Luna")}</p>
        <Etiqueta tono="ok">{tr("Confirmada")}</Etiqueta>
      </div>
      <p className="text-muted">{tr("Sáb 11 · 10:00 a 14:00 · 12 pasajeros")}</p>
      <div className="rounded-lg bg-surface p-2.5">
        <div className="flex justify-between"><span className="text-muted">{tr("Total")}</span><span className="font-semibold">$18,000</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full w-2/3 rounded-full bg-brand" /></div>
        <div className="mt-1 flex justify-between text-[10px] text-muted"><span>{tr("Anticipo $12,000")}</span><span>{tr("Resta $6,000")}</span></div>
      </div>
    </div>
  );
}

function Equipo() {
  const tr = useT();
  const gente = [[tr("Capitán"), tr("Mario R."), "08:30"], [tr("Marinero"), tr("Luis G."), "08:45"], [tr("Anfitriona"), tr("Sofía M."), "09:00"]];
  return (
    <ul className="space-y-2 text-xs">
      {gente.map(([rol, nombre, hora]) => (
        <li key={rol} className="flex items-center gap-2.5 rounded-lg bg-surface p-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-[10px] font-semibold text-pato">{nombre[0]}</span>
          <span className="min-w-0 flex-1"><span className="block font-medium">{nombre}</span><span className="text-[10px] text-muted">{rol}</span></span>
          <span className="flex items-center gap-1 text-[10px] text-muted"><Clock className="h-3 w-3" />{hora}</span>
        </li>
      ))}
    </ul>
  );
}

function Horario() {
  const tr = useT();
  const dias = tr.idioma === "en" ? ["M", "T", "W", "T", "F", "S", "S"] : ["L", "M", "M", "J", "V", "S", "D"];
  const filas: [string, string[]][] = [[tr("Mario"), ["T", "T", "T", "T", "-", "T", "D"]], [tr("Luis"), ["-", "T", "T", "V", "V", "T", "T"]], [tr("Sofía"), ["T", "-", "T", "T", "T", "T", "-"]]];
  const color: Record<string, string> = { T: "bg-brand/80 text-white", V: "bg-amber-300 text-amber-900", D: "bg-slate-300 text-slate-700", "-": "bg-transparent text-transparent" };
  return (
    <div className="space-y-1 text-[10px]">
      <div className="grid grid-cols-[3rem_repeat(7,1fr)] gap-1 text-center text-muted"><span />{dias.map((d, i) => <span key={i}>{d}</span>)}</div>
      {filas.map(([n, c]) => (
        <div key={n} className="grid grid-cols-[3rem_repeat(7,1fr)] items-center gap-1 text-center">
          <span className="truncate text-left font-medium">{n}</span>
          {c.map((x, i) => <span key={i} className={`rounded py-1 font-semibold ${color[x]}`}>{x}</span>)}
        </div>
      ))}
      <p className="pt-1 text-muted">{tr("T turno · V vacaciones · D descanso")}</p>
    </div>
  );
}

function Conciliacion() {
  const tr = useT();
  const movimientos: [string, string, boolean][] = [[tr("Depósito reserva Luna"), "+$12,000", true], [tr("Pago combustible"), "−$3,450", true], [tr("Transferencia sin identificar"), "+$2,800", false]];
  return (
    <div className="space-y-2 text-xs">
      {movimientos.map(([t, m, ok]) => (
        <div key={t} className="flex items-center gap-2 rounded-lg bg-surface p-2">
          {ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />}
          <span className="min-w-0 flex-1 truncate">{t}</span>
          <span className="font-medium tabular-nums">{m}</span>
        </div>
      ))}
      <p className="flex items-center gap-1 text-[10px] text-muted"><ArrowLeftRight className="h-3 w-3" />{tr("2 de 3 movimientos conciliados")}</p>
    </div>
  );
}

function Factura() {
  const tr = useT();
  return (
    <div className="space-y-2 text-xs">
      <div className="flex items-center justify-between"><p className="flex items-center gap-1.5 font-semibold"><FileText className="h-3.5 w-3.5 text-brand" />{tr("Factura CFDI 4.0")}</p><Etiqueta tono="ok">{tr("Timbrada")}</Etiqueta></div>
      <div className="space-y-1 rounded-lg bg-surface p-2.5">
        <div className="flex justify-between"><span className="text-muted">{tr("Subtotal")}</span><span>$15,517.24</span></div>
        <div className="flex justify-between"><span className="text-muted">{tr("IVA 16 %")}</span><span>$2,482.76</span></div>
        <div className="flex justify-between border-t border-line pt-1 font-semibold"><span>{tr("Total")}</span><span>$18,000.00</span></div>
      </div>
      <p className="text-[10px] text-muted">{tr("PDF y XML disponibles")}</p>
    </div>
  );
}

function Inventario() {
  const tr = useT();
  const items: [string, number, string][] = [[tr("Hielo (bolsas)"), 80, "bg-brand"], ["Agua 600 ml", 35, "bg-amber-400"], [tr("Combustible (L)"), 12, "bg-red-500"]];
  return (
    <ul className="space-y-2.5 text-xs">
      {items.map(([n, p, c]) => (
        <li key={n}>
          <div className="mb-1 flex justify-between"><span>{n}</span>{p < 20 ? <Etiqueta tono="aviso">{tr("Bajo mínimo")}</Etiqueta> : <span className="text-[10px] text-muted">{p} %</span>}</div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${c}`} style={{ width: `${p}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

function Reporte() {
  const tr = useT();
  const barras = [38, 52, 44, 68, 60, 82];
  return (
    <div className="text-xs">
      <div className="flex items-end justify-between"><div><p className="text-[10px] text-muted">{tr("Utilidad del mes")}</p><p className="text-base font-semibold">$86,400</p></div><Etiqueta tono="ok">+12 %</Etiqueta></div>
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {barras.map((h, i) => <div key={i} className={`flex-1 rounded-t ${i === barras.length - 1 ? "bg-brand" : "bg-brand/35"}`} style={{ height: `${h}%` }} />)}
      </div>
      <div className="mt-1 flex justify-between text-[9px] text-muted">{[tr("May"), tr("Jun"), tr("Jul"), tr("Ago"), tr("Sep"), tr("Oct")].map((m) => <span key={m}>{m}</span>)}</div>
    </div>
  );
}

function Traslado() {
  const tr = useT();
  return (
    <div className="space-y-2 text-xs">
      <div className="flex items-center justify-between"><p className="font-semibold">{tr("Traslado hotel → marina")}</p><Etiqueta tono="marca">{tr("En ruta")}</Etiqueta></div>
      <div className="flex items-center gap-2 text-muted"><MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />{tr("Hotel Playa · 08:15 ")}<span className="mx-1 h-px flex-1 bg-line" />{tr(" Marina · 08:45")}</div>
      <div className="flex items-center gap-2 rounded-lg bg-surface p-2"><UsersRound className="h-4 w-4 text-brand" /><span className="flex-1">{tr("Van 2 · Chofer Raúl")}</span><Check className="h-4 w-4 text-emerald-500" /></div>
    </div>
  );
}

const PIEZAS: { corto: string; titulo: string; texto: string; Vista: () => ReactNode }[] = [
  { corto: "Reservas", titulo: "Reservas con pagos parciales", texto: "Anticipos, saldo pendiente y estado de cada salida.", Vista: Reserva },
  { corto: "Equipo", titulo: "Equipo asignado por salida", texto: "Quién sale en cada reserva y a qué hora llega.", Vista: Equipo },
  { corto: "Horarios", titulo: "Horarios de la semana", texto: "Turnos, vacaciones y descansos en una sola vista.", Vista: Horario },
  { corto: "Conciliación", titulo: "Conciliación bancaria", texto: "Tu estado de cuenta contra tus ingresos y gastos.", Vista: Conciliacion },
  { corto: "Facturación", titulo: "Facturación CFDI · próximamente", texto: "Facturas de lo que cobras, con IVA desglosado.", Vista: Factura },
  { corto: "Inventario", titulo: "Inventario con alertas", texto: "Insumos por bodega y aviso al llegar al mínimo.", Vista: Inventario },
  { corto: "Reportes", titulo: "Reportes de rentabilidad", texto: "Ingresos, gastos y utilidad, mes a mes.", Vista: Reporte },
  { corto: "Traslados", titulo: "Traslados de clientes", texto: "Unidad, chofer, ruta y su cobro.", Vista: Traslado },
];

/** Un módulo a la vez, en grande: se elige en la lista (también con las flechas del teclado). */
export function Vitrina() {
  const tr = useT();
  const [activa, setActiva] = useState(0);
  const id = useId();
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  function conTeclado(e: KeyboardEvent) {
    const paso = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!paso) return;
    e.preventDefault();
    const sig = (activa + paso + PIEZAS.length) % PIEZAS.length;
    setActiva(sig);
    botones.current[sig]?.focus();
  }

  return (
    <div className="mt-14 grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-16">
      <div role="tablist" aria-label={tr("Módulos de ejemplo")} onKeyDown={conTeclado} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:col-span-5 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
        {PIEZAS.map((p, i) => {
          const sel = i === activa;
          return (
            <button key={p.corto} ref={(el) => { botones.current[i] = el; }} type="button" role="tab" id={`${id}-t${i}`} aria-selected={sel} aria-controls={`${id}-v${i}`} tabIndex={sel ? 0 : -1} onClick={() => setActiva(i)}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-left text-sm font-medium transition-colors lg:rounded-2xl lg:border-0 lg:px-6 lg:py-4 ${sel ? "border-brand bg-brand text-brand-fg lg:bg-surface lg:text-foreground lg:shadow-lg" : "border-line text-muted hover:text-foreground"}`}>
              <span className="lg:hidden">{tr(p.corto)}</span>
              <span className="hidden lg:block lg:text-lg">{tr(p.titulo)}</span>
              <span aria-hidden={!sel} className={`hidden transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none lg:grid ${sel ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                <span className="overflow-hidden"><span className="block pt-1 text-sm font-normal text-muted">{tr(p.texto)}</span></span>
              </span>
            </button>
          );
        })}
      </div>
      {/* Las ocho vistas comparten la misma celda, así la altura no brinca al cambiar */}
      <div className="grid lg:col-span-7">
        {PIEZAS.map((p, i) => {
          const sel = i === activa;
          return (
            <div key={p.corto} role="tabpanel" id={`${id}-v${i}`} aria-labelledby={`${id}-t${i}`} inert={!sel} className={`relative col-start-1 row-start-1 flex min-h-[24rem] flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-navy to-brand transition-opacity duration-500 motion-reduce:transition-none md:min-h-[34rem] ${sel ? "opacity-100" : "invisible opacity-0"}`}>
              <div className="relative flex flex-1 items-center justify-center p-5 md:p-12">
                <div aria-hidden className={`w-full max-w-sm select-none rounded-2xl bg-surface p-3 text-left shadow-2xl transition-transform duration-500 motion-reduce:transition-none md:[zoom:1.25] ${sel ? "translate-y-0" : "translate-y-6"}`}>
                  <div className="rounded-xl border border-line bg-background p-4"><p.Vista /></div>
                </div>
              </div>
              <p className="relative bg-navy/70 px-5 py-4 text-sm text-white backdrop-blur lg:hidden"><span className="block font-semibold">{tr(p.titulo)}</span>{tr(p.texto)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
