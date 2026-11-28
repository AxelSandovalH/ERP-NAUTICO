import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { IdiomaProvider } from "@/lib/i18n/client";
import { getIdioma, getT } from "@/lib/i18n/server";
import { RegistrarApp } from "@/components/instalar-app";
import { SITIO } from "@/lib/sitio";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const tr = await getT();
  return {
    metadataBase: new URL(SITIO),
    title: "FleetNautic",
    description: tr("Plataforma modular para operadores náuticos: reservas, flota, equipo, finanzas y facturación."),
    appleWebApp: { capable: true, title: "FleetNautic", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = { themeColor: "#0b132b" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const idioma = await getIdioma();
  return (
    <html lang={idioma} className={geist.variable}>
      <body className="min-h-screen antialiased">
        <IdiomaProvider idioma={idioma}>{children}<RegistrarApp /></IdiomaProvider>
      </body>
    </html>
  );
}
