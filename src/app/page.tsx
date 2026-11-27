import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSesion } from "@/lib/auth/session";
import { Landing } from "@/components/landing/landing";

export const metadata: Metadata = {
  title: "FleetNautic · Software para operadores náuticos",
  description: "Reservas, calendario, tripulación, nómina, finanzas, inventario y transporte para charters, tours y renta de embarcaciones. Agenda una demostración.",
  alternates: { canonical: "/" },
  other: { "product:price:amount": "6000.00", "product:price:currency": "MXN", "og:price:amount": "6000.00", "og:price:currency": "MXN" },
  twitter: { card: "summary_large_image", title: "FleetNautic · Tu operación náutica, bajo control", description: "Todo lo que necesita un operador náutico en un solo sistema. Agenda una demostración." },
  openGraph: { url: "/", siteName: "FleetNautic", title: "FleetNautic · Tu operación náutica, bajo control", description: "Todo lo que necesita un operador náutico en un solo sistema. Agenda una demostración.", type: "website", locale: "es_MX" },
};

// Quien ya inició sesión entra directo a su panel; los visitantes ven la landing
export default async function Home() {
  if (await getSesion()) redirect("/dashboard");
  return <Landing />;
}
