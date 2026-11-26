import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { RegistrarApp } from "@/components/instalar-app";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.fleetnautic.com"),
  title: "FleetNautic",
  description: "Plataforma modular para operadores náuticos: reservas, flota, equipo, finanzas y facturación.",
  appleWebApp: { capable: true, title: "FleetNautic", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#0b132b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={geist.variable}>
      <body className="min-h-screen antialiased">{children}<RegistrarApp /></body>
    </html>
  );
}
