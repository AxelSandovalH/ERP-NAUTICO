import { Campo, Input, Select, Textarea } from "../ui";
import { getT } from "@/lib/i18n/server";

type Valores = { zonaPescaId?: string | null; actividadId?: string; fecha?: string; hora?: string; cupo?: number; precioCentavos?: number; embarcacionId?: string | null; guiaId?: string | null; notas?: string | null };

/** `actividades` solo se pasa al programar (al editar, la actividad no cambia). */
export async function CamposSalida({ actividades, embarcaciones, guias, zonas, v = {} }: {
  actividades?: { id: string; nombre: string }[]; embarcaciones: { id: string; nombre: string; capacidad: number }[]; guias: { id: string; nombre: string }[];
  /** Solo en pesca */ zonas?: { id: string; nombre: string }[]; v?: Valores;
}) {
  const tr = await getT();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {actividades && (
        <Campo etiqueta={tr("Actividad")} className="sm:col-span-2">
          <Select name="actividadId" defaultValue={v.actividadId ?? ""} required>
            <option value="" disabled>{tr("Elige una actividad")}</option>
            {actividades.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
          </Select>
        </Campo>
      )}
      <Campo etiqueta={tr("Fecha")}><Input name="fecha" type="date" defaultValue={v.fecha} required /></Campo>
      <Campo etiqueta={tr("Hora de salida")}><Input name="hora" type="time" defaultValue={v.hora ?? "09:00"} required /></Campo>
      <Campo etiqueta={tr("Cupo")} ayuda={tr("Vacío = el de la actividad")}><Input name="cupo" type="number" min={1} max={500} defaultValue={v.cupo ?? ""} /></Campo>
      <Campo etiqueta={tr("Precio por persona")} ayuda={tr("Vacío = el de la actividad")}><Input name="precio" inputMode="decimal" defaultValue={v.precioCentavos != null ? String(v.precioCentavos / 100) : ""} /></Campo>
      <Campo etiqueta={tr("Embarcación")} ayuda={tr("Si la usa, queda ocupada en el calendario")}>
        <Select name="embarcacionId" defaultValue={v.embarcacionId ?? ""}>
          <option value="">{tr("Sin embarcación")}</option>
          {embarcaciones.map((e) => <option key={e.id} value={e.id}>{e.nombre}{tr(" (hasta ")}{e.capacidad})</option>)}
        </Select>
      </Campo>
      <Campo etiqueta={tr("Guía")}>
        <Select name="guiaId" defaultValue={v.guiaId ?? ""}>
          <option value="">{tr("Sin asignar")}</option>
          {guias.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
        </Select>
      </Campo>
      {zonas && (
        <Campo etiqueta={tr("Zona de pesca")}>
          <Select name="zonaPescaId" defaultValue={v.zonaPescaId ?? ""}>
            <option value="">{tr("Sin zona")}</option>
            {zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
          </Select>
        </Campo>
      )}
      <Campo etiqueta={tr("Notas")} className="sm:col-span-2"><Textarea name="notas" defaultValue={v.notas ?? ""} /></Campo>
    </div>
  );
}
