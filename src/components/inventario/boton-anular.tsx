"use client";
import { useTransition } from "react";
import { Boton } from "../ui";
import { useT } from "@/lib/i18n/client";

/** Anula un movimiento pidiendo el motivo. Si no se puede (p. ej. ya se usó lo comprado), avisa por qué. */
export function BotonAnular({ accion }: { accion: (motivo: string) => Promise<unknown> }) {
  const tr = useT();
  const [pendiente, iniciar] = useTransition();
  return (
    <Boton
      type="button" variante="peligro" disabled={pendiente}
      onClick={() => {
        const motivo = window.prompt(tr("Motivo de la anulación:"));
        if (!motivo) return;
        iniciar(async () => {
          const r = await accion(motivo);
          if (r && typeof r === "object" && "error" in r && r.error) window.alert(tr(String(r.error)));
        });
      }}
    >
      {pendiente ? "…" : tr("Anular")}
    </Boton>
  );
}
