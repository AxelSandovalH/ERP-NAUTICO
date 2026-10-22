import { requireModulo } from "@/lib/auth/session";
import { withTenant } from "@/lib/db/tenant";
import { puede } from "@/modules/permisos";
import { permiso } from "@/lib/actividades/modulos";
import { MESES, textoVeda } from "@/lib/pesca/reglas";
import { Campo, Card, Input, Insignia, PageHeader, Select, Tabla, Td, Th, Textarea, Vacio } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { alternarEspecieAccion, guardarEspecieAccion } from "../actions";

export const metadata = { title: "Especies · FleetNautic" };

function Meses({ name }: { name: string }) {
  return <Select name={name} defaultValue=""><option value="">—</option>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select>;
}

export default async function Pagina() {
  const s = await requireModulo("pesca", permiso("pesca", "ver"));
  const especies = await withTenant(s.tenantId, (tx) => tx.especiePesca.findMany({ orderBy: [{ activa: "desc" }, { nombre: "asc" }] }));
  const editar = puede(s.rol, permiso("pesca", "escribir"));
  return (
    <>
      <PageHeader titulo="Especies" sub="Catálogo de especies con su veda y talla mínima. Captura las reglas vigentes de tu zona: la app solo avisa con lo que tú configures." />
      {editar && (
        <Card className="mb-6">
          <h2 className="mb-3 font-semibold">Agregar especie</h2>
          <Formulario accion={guardarEspecieAccion.bind(null, null)} enviar="Agregar">
            <div className="grid gap-3 sm:grid-cols-3">
              <Campo etiqueta="Nombre"><Input name="nombre" required /></Campo>
              <Campo etiqueta="Nombre científico"><Input name="nombreCientifico" /></Campo>
              <Campo etiqueta="Talla mínima (cm)"><Input name="tallaMinimaCm" type="number" min={1} /></Campo>
              <Campo etiqueta="Veda desde"><Meses name="vedaDesdeMes" /></Campo>
              <Campo etiqueta="Veda hasta"><Meses name="vedaHastaMes" /></Campo>
              <Campo etiqueta="Notas"><Textarea name="notas" className="min-h-10" /></Campo>
            </div>
          </Formulario>
        </Card>
      )}
      {especies.length === 0 ? <Vacio>Aún no hay especies registradas.</Vacio> : (
        <Tabla>
          <thead><tr><Th>Especie</Th><Th>Veda</Th><Th>Talla mínima</Th><Th>Estado</Th>{editar && <Th>{""}</Th>}</tr></thead>
          <tbody>
            {especies.map((e) => (
              <tr key={e.id} className={e.activa ? "" : "opacity-50"}>
                <Td><span className="font-medium">{e.nombre}</span>{e.nombreCientifico && <span className="block text-xs italic text-muted">{e.nombreCientifico}</span>}</Td>
                <Td>{textoVeda(e.vedaDesdeMes, e.vedaHastaMes) ?? "—"}</Td>
                <Td>{e.tallaMinimaCm ? `${e.tallaMinimaCm} cm` : "—"}</Td>
                <Td><Insignia tono={e.activa ? "verde" : "gris"}>{e.activa ? "Activa" : "Inactiva"}</Insignia></Td>
                {editar && <Td><BotonAccion etiqueta={e.activa ? "Desactivar" : "Activar"} accion={alternarEspecieAccion.bind(null, e.id, !e.activa)} /></Td>}
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </>
  );
}
