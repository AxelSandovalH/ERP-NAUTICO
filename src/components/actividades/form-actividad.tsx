import { Campo, Input, Select, Textarea } from "../ui";
import { NIVELES_BUCEO } from "@/lib/buceo/reglas";
import { getT } from "@/lib/i18n/server";

type Valores = { nivelMinimo?: string | null; profundidadMaxM?: number | null; nombre?: string; descripcion?: string | null; duracionMin?: number; precioCentavos?: number; cupo?: number; color?: string; puntoEncuentro?: string | null; notas?: string | null };

export async function CamposActividad({ v = {}, buceo = false }: { v?: Valores; buceo?: boolean }) {
  const tr = await getT();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo etiqueta={tr("Nombre")} className="sm:col-span-2"><Input name="nombre" defaultValue={v.nombre} placeholder={tr("Snorkel en catamarán")} required /></Campo>
      <Campo etiqueta={tr("Descripción")} ayuda={tr("Lo que incluye y lo que el cliente debe saber")} className="sm:col-span-2"><Textarea name="descripcion" defaultValue={v.descripcion ?? ""} /></Campo>
      <Campo etiqueta={tr("Duración (horas)")}><Input name="horas" type="number" step="0.25" min="0.25" max="24" defaultValue={v.duracionMin ? v.duracionMin / 60 : 4} required /></Campo>
      <Campo etiqueta={tr("Precio por persona")}><Input name="precio" inputMode="decimal" defaultValue={v.precioCentavos != null ? String(v.precioCentavos / 100) : ""} placeholder="1200" required /></Campo>
      <Campo etiqueta={tr("Cupo por salida")} ayuda={tr("Lugares disponibles en cada salida (se puede ajustar en cada una)")}><Input name="cupo" type="number" min={1} max={500} defaultValue={v.cupo ?? 12} required /></Campo>
      <Campo etiqueta={tr("Color en el calendario")}><Input name="color" type="color" defaultValue={v.color ?? "#0ea5e9"} className="h-10 w-full rounded-lg border border-line bg-surface p-1" /></Campo>
      {buceo && (
        <>
          <Campo etiqueta={tr("Certificación mínima")} ayuda={tr("Quien tenga menos nivel se marca como alerta al reservar")}>
            <Select name="nivelMinimo" defaultValue={v.nivelMinimo ?? ""}>
              <option value="">{tr("Sin requisito")}</option>
              {Object.entries(NIVELES_BUCEO).map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}
            </Select>
          </Campo>
          <Campo etiqueta={tr("Profundidad máxima (m)")}><Input name="profundidadMaxM" type="number" min={1} max={150} defaultValue={v.profundidadMaxM ?? ""} /></Campo>
        </>
      )}
      <Campo etiqueta={tr("Punto de encuentro")} className="sm:col-span-2"><Input name="puntoEncuentro" defaultValue={v.puntoEncuentro ?? ""} placeholder={tr("Muelle 3, Marina Cabo")} /></Campo>
      <Campo etiqueta={tr("Notas internas")} className="sm:col-span-2"><Textarea name="notas" defaultValue={v.notas ?? ""} /></Campo>
    </div>
  );
}
