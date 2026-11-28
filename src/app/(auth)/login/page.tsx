import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, Campo, Input } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { getSesion } from "@/lib/auth/session";
import { BotonGoogle } from "@/components/boton-google";
import { login } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Iniciar sesión")} · FleetNautic` };
}

const AVISOS: Record<string, string> = {
  confirmacion: "El enlace de confirmación no es válido o expiró. Inicia sesión o pide uno nuevo.",
  google: "No se pudo iniciar sesión con Google. Inténtalo de nuevo.",
  inactivo: "Tu cuenta no está activa. Contacta a tu administrador.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const tr = await getT();
  const { error } = await searchParams;
  if (await getSesion()) redirect("/dashboard");
  return (
    <Card>
      <h1 className="mb-4 text-xl font-semibold">{tr("Iniciar sesión")}</h1>
      {error && AVISOS[error] && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">{tr(AVISOS[error])}</p>
      )}
      <Formulario accion={login} enviar={tr("Entrar")}>
        <Campo etiqueta={tr("Correo")}><Input name="email" type="email" autoComplete="email" required autoFocus /></Campo>
        <Campo etiqueta={tr("Contraseña")}><Input name="password" type="password" autoComplete="current-password" required /></Campo>
      </Formulario>
      <BotonGoogle />
      <p className="mt-4 text-center text-sm text-muted">{tr("¿Sin cuenta? ")}<Link href="/registro" className="font-medium text-brand">{tr("Crea tu empresa")}</Link>
      </p>
    </Card>
  );
}
