import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { permiso } from "@/lib/actividades/modulos";
import { MESES, textoVeda } from "@/lib/pesca/reglas";
import { Campo, Card, Input, Insignia, PageHeader, Select, Tabla, Td, Th, Textarea, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { alternarEspecieAccion, guardarEspecieAccion } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Especies")} · FleetNautic` };
}

async function Meses({ name }: { name: string }) {
  const tr = await getT();
  return <Select name={name} defaultValue=""><option value="">—</option>{MESES.map((m, i) => <option key={m} value={i + 1}>{tr(m)}</option>)}</Select>;
}

export default async function Pagina() {
  const tr = await getT();
  const s = await requireModulo("pesca", permiso("pesca", "ver"));
  const especies = await withTenant(s.tenantId, (tx) => tx.especiePesca.findMany({ orderBy: [{ activa: "desc" }, { nombre: "asc" }] }));
  const editar = puede(s.rol, permiso("pesca", "escribir"));
  return (
    <>
      <PageHeader titulo={tr("Especies")} sub={tr("Catálogo de especies con su veda y talla mínima. Captura las reglas vigentes de tu zona: la app solo avisa con lo que tú configures.")} />
      {editar && (
        <Card className="mb-6">
          <h2 className="mb-3 font-semibold">{tr("Agregar especie")}</h2>
          <Formulario accion={guardarEspecieAccion.bind(null, null)} enviar={tr("Agregar")}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo etiqueta={tr("Nombre")}><Input name="nombre" required /></Campo>
              <Campo etiqueta={tr("Nombre científico")}><Input name="nombreCientifico" /></Campo>
              <Campo etiqueta={tr("Talla mínima (cm)")}><Input name="tallaMinimaCm" type="number" min={1} /></Campo>
              <Campo etiqueta={tr("Veda desde")}><Meses name="vedaDesdeMes" /></Campo>
              <Campo etiqueta={tr("Veda hasta")}><Meses name="vedaHastaMes" /></Campo>
              <Campo etiqueta={tr("Notas")}><Textarea name="notas" className="min-h-10" /></Campo>
            </div>
          </Formulario>
        </Card>
      )}
      {especies.length === 0 ? <Vacio>{tr("Aún no hay especies registradas.")}</Vacio> : (
        <Tabla>
          <thead><tr><Th>{tr("Especie")}</Th><Th>{tr("Veda")}</Th><Th>{tr("Talla mínima")}</Th><Th>{tr("Estado")}</Th>{editar && <Th>{""}</Th>}</tr></thead>
          <tbody>
            {especies.map((e) => (
              <tr key={e.id} className={e.activa ? "" : "opacity-50"}>
                <Td><span className="font-medium">{e.nombre}</span>{e.nombreCientifico && <span className="block text-xs italic text-muted">{e.nombreCientifico}</span>}</Td>
                <Td>{textoVeda(e.vedaDesdeMes, e.vedaHastaMes, tr) ?? "—"}</Td>
                <Td>{e.tallaMinimaCm ? `${e.tallaMinimaCm} cm` : "—"}</Td>
                <Td><Insignia tono={e.activa ? "verde" : "gris"}>{e.activa ? tr("Activa") : tr("Inactiva")}</Insignia></Td>
                {editar && <Td><BotonAccion etiqueta={e.activa ? tr("Desactivar") : tr("Activar")} accion={alternarEspecieAccion.bind(null, e.id, !e.activa)} /></Td>}
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
