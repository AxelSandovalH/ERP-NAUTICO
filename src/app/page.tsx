import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSesion } from "@/lib/auth/session";
import { getT } from "@/lib/i18n/server";
import { Landing } from "@/components/landing/landing";

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getT();
  const titulo = tr("FleetNautic · Tu operación náutica, bajo control");
  const resumen = tr("Todo lo que necesita un operador náutico en un solo sistema. Agenda una demostración.");
  return {
    title: tr("FleetNautic · Software para operadores náuticos"),
    description: tr("Reservas, calendario, tripulación, nómina, finanzas, inventario y transporte para charters, tours y renta de embarcaciones. Agenda una demostración."),
    alternates: { canonical: "/" },
    other: { "product:price:amount": "6000.00", "product:price:currency": "MXN", "og:price:amount": "6000.00", "og:price:currency": "MXN" },
    twitter: { card: "summary_large_image", title: titulo, description: resumen },
    openGraph: { url: "/", siteName: "FleetNautic", title: titulo, description: resumen, type: "website", locale: tr.idioma === "en" ? "en_US" : "es_MX" },
  };
}

// Quien ya inició sesión entra directo a su panel; los visitantes ven la landing
export default async function Home() {
  if (await getSesion()) redirect("/dashboard");
  return <Landing />;
}
