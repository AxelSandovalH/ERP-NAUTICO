import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/sitio";

// La landing, el acceso y las páginas legales son públicos; el resto es la aplicación (con sesión)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/registro", "/login", "/privacidad", "/terminos", "/opengraph-image"], disallow: ["/dashboard", "/configuracion", "/api/", "/auth/"] },
    sitemap: `${SITIO}/sitemap.xml`,
  };
}
