import { Campo, Input, Select, Textarea } from "./ui";
import { TIPOS_CUENTA } from "@/lib/etiquetas";
import { getT } from "@/lib/i18n/server";

type V = { nombre?: string; tipo?: string; moneda?: string; saldoInicialCentavos?: number; notas?: string | null; activa?: boolean };

export async function CamposCuenta({ v = {}, conActiva = false }: { v?: V; conActiva?: boolean }) {
  const tr = await getT();
  return (
    <div className="space-y-4">
      <Campo etiqueta={tr("Nombre")}><Input name="nombre" defaultValue={v.nombre} placeholder={tr("Caja oficina, Banorte MXN…")} required /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta={tr("Tipo")}><Select name="tipo" defaultValue={v.tipo ?? "BANCO"}>{Object.entries(TIPOS_CUENTA).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
        <Campo etiqueta={tr("Moneda")}><Select name="moneda" defaultValue={v.moneda ?? "MXN"}><option value="MXN">{tr("Pesos (MXN)")}</option><option value="USD">{tr("Dólares (USD)")}</option></Select></Campo>
      </div>
      <Campo etiqueta={tr("Saldo inicial")} ayuda={tr("Lo que ya había al empezar a usar el sistema (puede ser negativo en una tarjeta)")}>
        <Input name="saldoInicial" inputMode="decimal" defaultValue={v.saldoInicialCentavos ? String(v.saldoInicialCentavos / 100) : ""} />
      </Campo>
      <Campo etiqueta={tr("Notas")}><Textarea name="notas" defaultValue={v.notas ?? ""} /></Campo>
      {conActiva && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="activa" defaultChecked={v.activa ?? true} />{tr(" Activa (se puede usar en movimientos nuevos)")}</label>}
    </div>
  );
}
