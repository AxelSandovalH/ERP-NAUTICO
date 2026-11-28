"use client";
import { useActionState, type ReactNode } from "react";
import { Boton } from "./ui";
import { useT } from "@/lib/i18n/client";

export type EstadoForm = { error?: string; ok?: string; id?: string } | undefined;
type Accion = (prev: EstadoForm, fd: FormData) => Promise<EstadoForm>;

/** Formulario con server action: muestra el error devuelto y bloquea el botón mientras envía. */
export function Formulario({
  accion, children, enviar, className, variante,
}: { accion: Accion; children: ReactNode; enviar?: string; className?: string; variante?: "primario" | "suave" | "peligro" }) {
  const tr = useT();
  const [estado, ejecutar, pendiente] = useActionState(accion, undefined);
  return (
    <form action={ejecutar} className={className ?? "space-y-4"}>
      {children}
      {estado?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {tr(estado.error)}
        </p>
      )}
      {estado?.ok && <p className="text-sm text-emerald-600">{tr(estado.ok)}</p>}
      <Boton type="submit" disabled={pendiente} variante={variante}>
        {pendiente ? tr("Guardando…") : enviar ?? tr("Guardar")}
      </Boton>
    </form>
  );
}
