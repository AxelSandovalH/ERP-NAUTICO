import type { MetadataRoute } from "next";

// Permite instalar FleetNautic en el celular o la computadora desde el navegador
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "FleetNautic",
    short_name: "FleetNautic",
    description: "La operación de tu flota, en orden.",
    lang: "es-MX",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0b132b",
    theme_color: "#0b132b",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Calendario", url: "/calendario" },
      { name: "Nueva reserva", url: "/reservas/nueva" },
      { name: "Checar asistencia", url: "/asistencia" },
    ],
  };
}
