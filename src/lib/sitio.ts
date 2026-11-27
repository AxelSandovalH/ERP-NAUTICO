/** Dirección pública del sitio, para buscadores y vistas previas al compartir. El dominio sin `www` redirige,
 *  y no todas las aplicaciones siguen ese salto al buscar la imagen: aquí siempre se usa el que responde directo. */
export const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.fleetnautic.com")
  .replace(/\/+$/, "")
  .replace("https://fleetnautic.com", "https://www.fleetnautic.com");
