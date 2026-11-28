"use client";
import { useT } from "@/lib/i18n/client";
import { useState, useTransition } from "react";
import { leerHoja } from "./leer-hoja";
import { Boton, Campo, Card, Input, Insignia, Select, Tabla, Td, Th } from "./ui";
import { ENTIDADES, MAX_FILAS, PLANTILLAS, leerFilas, plantillaCsv, type Entidad } from "@/lib/importar/plantillas";
import type { Respuesta } from "@/app/(app)/configuracion/importar/actions";

const TONO = { nuevo: "verde", omitido: "gris", error: "rojo" } as const;
const ETIQUETA = { nuevo: "Se importará", omitido: "Se omite", error: "Con error" } as const;

function descargar(e: Entidad) {
  const url = URL.createObjectURL(new Blob([plantillaCsv(e)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = `fleetnautic-${e}.csv`; a.click();
  URL.revokeObjectURL(url);
}

/** Carga masiva en dos pasos: primero se revisa (sin guardar nada) y luego se importa. */
export function ImportarDatos({ accion, permitidas, conIngresos }: { accion: (e: unknown) => Promise<Respuesta>; permitidas: Entidad[]; conIngresos: boolean }) {
  const tr = useT();
  const [entidad, setEntidad] = useState<Entidad>(permitidas[0]);
  const [tabla, setTabla] = useState<string[][] | null>(null);
  const [revision, setRevision] = useState<Extract<Respuesta, { resultados: unknown }> | null>(null);
  const [hecho, setHecho] = useState(false);
  const [ingresos, setIngresos] = useState(false);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0); // al reiniciar se vacía el selector de archivo
  const [pendiente, iniciar] = useTransition();
  const plantilla = PLANTILLAS[entidad];

  const limpiar = () => { setTabla(null); setRevision(null); setHecho(false); setError(""); };

  function enviar(t: string[][], simular: boolean, conIng: boolean) {
    setError("");
    iniciar(async () => {
      try {
        const r = await accion({ entidad, tabla: t, simular, conIngresos: conIng });
        if ("error" in r) { setError(r.error); setRevision(null); return; }
        setRevision(r); setHecho(!simular);
      } catch {
        setError(tr("No se pudo completar. Revisa tu conexión y vuelve a intentarlo; si el archivo es grande, divídelo."));
      }
    });
  }

  async function elegir(archivo: File | undefined) {
    limpiar();
    if (!archivo) return;
    if (archivo.size > 2_000_000) { setError(tr("El archivo pesa más de 2 MB.")); return; }
    try {
      const t = await leerHoja(archivo);
      const { filas, faltan } = leerFilas(entidad, t);
      if (faltan.length) { setError(tr("Al archivo le {0}: {1}.", { 0: faltan.length === 1 ? tr("falta la columna") : tr("faltan las columnas"), 1: faltan.join(", ") })); return; }
      if (!filas.length) { setError(tr("El archivo no tiene filas con datos.")); return; }
      if (filas.length > MAX_FILAS) { setError(tr("El archivo tiene {0} filas; el máximo es {1}.", { 0: filas.length, 1: MAX_FILAS })); return; }
      setTabla(t); enviar(t, true, ingresos);
    } catch (e) {
      setError(e instanceof Error ? e.message : tr("No se pudo leer el archivo."));
    }
  }

  const cuenta = (k: keyof typeof ETIQUETA) => revision?.resultados.filter((r) => r.estado === k).length ?? 0;
  const nuevos = cuenta("nuevo");
  // Primero lo que hay que corregir
  const ordenados = revision ? [...revision.resultados].sort((a, b) => Number(b.estado === "error") - Number(a.estado === "error") || a.fila - b.fila) : [];

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-3 font-semibold">{tr("1. Elige qué vas a cargar y descarga la plantilla")}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <Campo etiqueta={tr("Datos")}>
            <Select value={entidad} disabled={pendiente} onChange={(e) => { setEntidad(e.target.value as Entidad); setIntento((n) => n + 1); limpiar(); }}>
              {ENTIDADES.filter((e) => permitidas.includes(e)).map((e) => <option key={e} value={e}>{tr(PLANTILLAS[e].titulo)}</option>)}
            </Select>
          </Campo>
          <Boton type="button" variante="suave" onClick={() => descargar(entidad)}>{tr("Descargar plantilla de ")}{tr(plantilla.titulo).toLowerCase()}</Boton>
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-brand">{tr("Qué va en cada columna")}</summary>
          <div className="mt-3">
            <Tabla>
              <thead><tr><Th>{tr("Columna")}</Th><Th>{tr("Qué escribir")}</Th><Th>{tr("Ejemplo")}</Th></tr></thead>
              <tbody>
                {plantilla.columnas.map((c) => (
                  <tr key={c.clave}><Td><span className="font-medium">{c.titulo}</span>{c.obligatoria && <span className="ml-1 text-xs text-muted">{tr("(obligatoria)")}</span>}</Td><Td>{tr(c.ayuda)}</Td><Td>{c.ejemplo}</Td></tr>
                ))}
              </tbody>
            </Tabla>
          </div>
        </details>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">{tr("2. Sube el archivo y revisa")}</h2>
        <Campo etiqueta={tr("Archivo CSV o Excel (.xlsx)")} ayuda={tr("Hasta {0} filas y 2 MB. Al subirlo solo se revisa: no se guarda nada hasta que confirmes.", { 0: MAX_FILAS })}>
          <Input key={intento} type="file" accept=".csv,.txt,.xlsx" disabled={pendiente} onChange={(e) => elegir(e.target.files?.[0])} />
        </Campo>
        {entidad === "reservas" && conIngresos && (
          <label className="mt-3 flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={ingresos} disabled={pendiente || hecho} onChange={(e) => { setIngresos(e.target.checked); if (tabla) enviar(tabla, true, e.target.checked); }} />
            <span>{tr("Registrar los anticipos como ingresos en mis cuentas")}<span className="block text-xs text-muted">{tr("Márcalo solo si ese dinero no está ya incluido en el saldo inicial de tus cuentas; si lo está, se contaría dos veces.")}</span></span>
          </label>
        )}
        {pendiente && <p role="status" className="mt-3 text-sm text-muted">{tr("Procesando… puede tardar un par de minutos con archivos grandes.")}</p>}
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{tr(error)}</p>}
      </Card>

      {revision && !pendiente && (
        <section>
          <h2 className="mb-2 font-semibold">{hecho ? tr("Resultado") : tr("3. Confirma")}</h2>
          <p className="mb-3 text-sm" role="status">
            <strong>{nuevos}</strong> {hecho ? tr(nuevos === 1 ? "importada" : "importadas") : (nuevos === 1 ? tr("se importará") : tr("se importarán"))} · <strong>{cuenta("omitido")}</strong> {cuenta("omitido") === 1 ? tr("omitida por repetida") : tr("omitidas por repetidas")} · <strong>{cuenta("error")}</strong>{tr(" con error")}{revision.ignoradas.length > 0 && <span className="block text-muted">{tr("Columnas que no se usan: ")}{revision.ignoradas.join(", ")}.</span>}
          </p>
          <div className="mb-4 flex flex-wrap gap-2">
            {!hecho && tabla && nuevos > 0 && <Boton type="button" onClick={() => enviar(tabla, false, ingresos)}>{tr("Importar ")}{nuevos} {tr(nuevos === 1 ? "fila" : "filas")}</Boton>}
            <Boton type="button" variante="suave" onClick={() => { setIntento((n) => n + 1); limpiar(); }}>{hecho ? tr("Importar otro archivo") : tr("Cancelar")}</Boton>
          </div>
          <Tabla>
            <thead><tr><Th>{tr("Fila")}</Th><Th>{tr("Estado")}</Th><Th>{tr("Detalle")}</Th></tr></thead>
            <tbody>
              {ordenados.map((r) => (
                <tr key={r.fila}><Td>{r.fila}</Td><Td><Insignia tono={TONO[r.estado]}>{hecho && r.estado === "nuevo" ? tr("Importada") : tr(ETIQUETA[r.estado])}</Insignia></Td><Td>{r.detalle && tr(r.detalle)}</Td></tr>
              ))}
            </tbody>
          </Tabla>
        </section>
      )}
    </div>
  );
}
