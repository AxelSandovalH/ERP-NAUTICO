import { Campo, Input, Select, Textarea } from "../ui";
import { TIPOS_TRASLADO } from "@/lib/transporte/horario";
import { getT } from "@/lib/i18n/server";

export type ValoresTraslado = { tipo?: string; fecha?: string; hora?: string; duracion?: number; origen?: string; destino?: string; pax?: number; unidadId?: string | null; choferId?: string | null; precio?: string; notas?: string | null };

/** Campos del traslado (alta y edición). La reserva se elige solo al crear; al editar va fija. */
export async function CamposTraslado({ v = {}, reservaId, reservas, unidades, choferes }: {
  v?: ValoresTraslado; reservaId?: string;
  reservas?: { id: string; etiqueta: string }[];
  unidades: { id: string; nombre: string; capacidad: number }[]; choferes: { id: string; nombre: string }[];
}) {
  const tr = await getT();
  return (
    <div className="space-y-4">
      {reservas ? (
        <Campo etiqueta={tr("Reserva")}><Select name="reservaId" defaultValue={reservaId ?? ""} required><option value="" disabled>{tr("Elige la reserva…")}</option>{reservas.map((r) => <option key={r.id} value={r.id}>{r.etiqueta}</option>)}</Select></Campo>
      ) : <input type="hidden" name="reservaId" value={reservaId} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta={tr("Tipo")}><Select name="tipo" defaultValue={v.tipo ?? "IDA"}>{Object.entries(TIPOS_TRASLADO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</Select></Campo>
        <Campo etiqueta={tr("Fecha")}><Input type="date" name="fecha" defaultValue={v.fecha} required /></Campo>
        <Campo etiqueta={tr("Hora de recogida")}><Input type="time" name="hora" defaultValue={v.hora} required /></Campo>
        <Campo etiqueta={tr("Duración (min)")}><Input type="number" name="duracion" min={15} max={720} step={5} defaultValue={v.duracion ?? 60} required /></Campo>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta={tr("Recoger en")}><Input name="origen" defaultValue={v.origen} placeholder={tr("Hotel Riu, habitación 214")} required /></Campo>
        <Campo etiqueta={tr("Llevar a")}><Input name="destino" defaultValue={v.destino} placeholder={tr("Marina Cabo San Lucas")} required /></Campo>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta={tr("Pasajeros")}><Input type="number" name="pax" min={1} defaultValue={v.pax ?? 1} required /></Campo>
        <Campo etiqueta={tr("Unidad")}><Select name="unidadId" defaultValue={v.unidadId ?? ""}><option value="">{tr("Sin asignar")}</option>{unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre} ({u.capacidad}{tr(" pax)")}</option>)}</Select></Campo>
        <Campo etiqueta={tr("Chofer")}><Select name="choferId" defaultValue={v.choferId ?? ""}><option value="">{tr("Sin asignar")}</option>{choferes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</Select></Campo>
        <Campo etiqueta={tr("Precio")} ayuda={tr("Se cobra aparte de la reserva")}><Input name="precio" inputMode="decimal" defaultValue={v.precio} placeholder="0.00" /></Campo>
      </div>
      <Campo etiqueta={tr("Notas")}><Textarea name="notas" defaultValue={v.notas ?? ""} placeholder={tr("Equipaje, silla para niño, quién recibe…")} /></Campo>
    </div>
  );
}
