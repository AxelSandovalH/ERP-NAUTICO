import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, Campo, Input } from "@/components/ui";
import { Formulario } from "@/components/formulario";
import { getSesion } from "@/lib/auth/session";
import { BotonGoogle } from "@/components/boton-google";
import { registrar } from "../actions";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const tr = await getT();
  return { title: `${tr("Crear cuenta")} · FleetNautic` };
}

export default async function RegistroPage() {
  const tr = await getT();
  if (await getSesion()) redirect("/dashboard");
  return (
    <Card>
      <h1 className="mb-1 text-xl font-semibold">{tr("Crea tu empresa")}</h1>
      <p className="mb-4 text-sm text-muted">{tr("Prueba con todos los módulos. Sin tarjeta.")}</p>
      <Formulario accion={registrar} enviar={tr("Crear cuenta")}>
        <Campo etiqueta={tr("Nombre de la empresa")}><Input name="empresa" required /></Campo>
        <Campo etiqueta={tr("Tu nombre")}><Input name="nombre" autoComplete="name" required /></Campo>
        <Campo etiqueta={tr("Correo")}><Input name="email" type="email" autoComplete="email" required /></Campo>
        <Campo etiqueta={tr("Contraseña")} ayuda={tr("Mínimo 8 caracteres")}><Input name="password" type="password" autoComplete="new-password" minLength={8} required /></Campo>
      </Formulario>
      <BotonGoogle texto={tr("Registrarme con Google")} />
      <p className="mt-4 text-center text-sm text-muted">{tr("¿Ya tienes cuenta? ")}<Link href="/login" className="font-medium text-brand">{tr("Inicia sesión")}</Link>
      </p>
    </Card>
  );
}
