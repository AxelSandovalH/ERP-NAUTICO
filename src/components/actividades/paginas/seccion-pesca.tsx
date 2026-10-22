import { Campo, Card, Input, Insignia, Select, Tabla, Td, Th } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { BotonAccion } from "@/components/boton-accion";
import { resumenCapturas, textoVeda } from "@/lib/pesca/reglas";
import type { detallePesca } from "@/lib/pesca/servicio";
import { eliminarCapturaAccion, registrarCapturaAccion } from "@/app/(app)/pesca/actions";

type Detalle = Awaited<ReturnType<typeof detallePesca>>;
const kg = (g: number) => `${(g / 1000).toLocaleString("es-MX", { maximumFractionDigits: 2 })} kg`;

/** Bitácora de capturas de la salida: especie, cantidad, peso, talla y si se liberó. */
export function SeccionPesca({ salidaId, d, editable }: { salidaId: string; d: Detalle; editable: boolean }) {
  const resumen = resumenCapturas(d.capturas.map((c) => ({ especie: c.especie.nombre, cantidad: c.cantidad, pesoGramos: c.pesoGramos, liberada: c.liberada })));
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">Bitácora de capturas</h2>
      {resumen.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {resumen.map((r) => (
            <Insignia key={r.especie} tono="gris">{r.especie}: {r.retenidas} retenidas{r.liberadas ? ` · ${r.liberadas} liberadas` : ""}{r.pesoGramos ? ` · ${kg(r.pesoGramos)}` : ""}</Insignia>
          ))}
        </div>
      )}
      {editable && (
        <Card className="mb-4">
          {d.especies.length === 0 ? <p className="text-sm text-muted">Primero da de alta las especies en la pestaña Especies.</p> : (
            <Formulario accion={registrarCapturaAccion.bind(null, salidaId)} enviar="Registrar captura">
              <div className="grid gap-3 sm:grid-cols-3">
                <Campo etiqueta="Especie">
                  <Select name="especieId" defaultValue="">
                    <option value="">— Elige —</option>
                    {d.especies.map((e) => <option key={e.id} value={e.id}>{e.nombre}{textoVeda(e.vedaDesdeMes, e.vedaHastaMes) ? ` (veda ${textoVeda(e.vedaDesdeMes, e.vedaHastaMes)})` : ""}</option>)}
                  </Select>
                </Campo>
                <Campo etiqueta="Cantidad"><Input name="cantidad" type="number" min={1} defaultValue={1} required /></Campo>
                <Campo etiqueta="Peso total (kg)"><Input name="pesoKg" inputMode="decimal" /></Campo>
                <Campo etiqueta="Talla (cm)"><Input name="tallaCm" type="number" min={1} /></Campo>
                <Campo etiqueta="Pescador">
                  <Select name="reservaId" defaultValue=""><option value="">— Grupo —</option>{d.reservas.map((r) => <option key={r.id} value={r.id}>{r.cliente.nombre}</option>)}</Select>
                </Campo>
                <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="liberada" /> Liberada</label>
              </div>
            </Formulario>
          )}
        </Card>
      )}
      {d.capturas.length === 0 ? <p className="text-sm text-muted">Aún no hay capturas registradas.</p> : (
        <Tabla>
          <thead><tr><Th>Especie</Th><Th>Cantidad</Th><Th>Peso</Th><Th>Talla</Th><Th>Pescador</Th><Th>{""}</Th></tr></thead>
          <tbody>
            {d.capturas.map((c) => (
              <tr key={c.id}>
                <Td><span className="font-medium">{c.especie.nombre}</span>{c.liberada && <span className="ml-2"><Insignia tono="verde">Liberada</Insignia></span>}</Td>
                <Td>{c.cantidad}</Td>
                <Td>{c.pesoGramos ? kg(c.pesoGramos) : "—"}</Td>
                <Td>{c.tallaCm ? `${c.tallaCm} cm` : "—"}</Td>
                <Td>{c.reserva?.cliente.nombre ?? "Grupo"}</Td>
                <Td>{editable && <BotonAccion etiqueta="Quitar" variante="peligro" accion={eliminarCapturaAccion.bind(null, c.id)} confirmar="¿Quitar esta captura?" />}</Td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </section>
  );
}
