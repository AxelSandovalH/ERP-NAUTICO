import { Campo, Input, Select, Textarea } from "./ui";
import { ESTADOS_EMBARCACION, TIPOS_EMBARCACION } from "@/lib/etiquetas";
import { getT } from "@/lib/i18n/server";

type Valores = {
  nombre?: string; tipo?: string; capacidad?: number; esloraPies?: number | null;
  color?: string; estado?: string; notas?: string | null;
  precioCasaCentavos?: number | null; paxIncluidosCasa?: number | null; extraPaxCasaCentavos?: number | null;
};

export async function CamposEmbarcacion({ v = {}, conEstado = false }: { v?: Valores; conEstado?: boolean }) {
  const tr = await getT();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo etiqueta={tr("Nombre")}><Input name="nombre" defaultValue={v.nombre} required /></Campo>
      <Campo etiqueta={tr("Tipo")}>
        <Select name="tipo" defaultValue={v.tipo ?? "YATE"}>
          {Object.entries(TIPOS_EMBARCACION).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}
        </Select>
      </Campo>
      <Campo etiqueta={tr("Capacidad (pasajeros)")}><Input name="capacidad" type="number" min={1} defaultValue={v.capacidad ?? 10} required /></Campo>
      <Campo etiqueta={tr("Eslora (pies)")}><Input name="esloraPies" type="number" min={1} defaultValue={v.esloraPies ?? ""} /></Campo>
      <Campo etiqueta={tr("Color en calendario")}><Input name="color" type="color" defaultValue={v.color ?? "#0ea5e9"} className="h-10 w-full rounded-lg border border-line bg-surface p-1" /></Campo>
      {conEstado && (
        <Campo etiqueta={tr("Estado")}>
          <Select name="estado" defaultValue={v.estado ?? "ACTIVA"}>
            {Object.entries(ESTADOS_EMBARCACION).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}
          </Select>
        </Campo>
      )}
      <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:col-span-2 sm:grid-cols-3">
        <legend className="px-2 text-sm font-medium">{tr("Precio casa ")}<span className="font-normal text-muted">{tr("(base de comisiones sobre balance)")}</span></legend>
        <Campo etiqueta={tr("Precio casa")}><Input name="precioCasa" inputMode="decimal" defaultValue={v.precioCasaCentavos != null ? String(v.precioCasaCentavos / 100) : ""} /></Campo>
        <Campo etiqueta={tr("Pax incluidos")}><Input name="paxIncluidosCasa" type="number" min={1} defaultValue={v.paxIncluidosCasa ?? ""} /></Campo>
        <Campo etiqueta={tr("Extra por pasajero")}><Input name="extraPaxCasa" inputMode="decimal" defaultValue={v.extraPaxCasaCentavos != null ? String(v.extraPaxCasaCentavos / 100) : ""} /></Campo>
      </fieldset>
      <Campo etiqueta={tr("Notas")} className="sm:col-span-2"><Textarea name="notas" defaultValue={v.notas ?? ""} /></Campo>
    </div>
  );
}
