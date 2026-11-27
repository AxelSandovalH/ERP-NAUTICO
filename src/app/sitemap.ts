import type { MetadataRoute } from "next";
import { SITIO } from "@/lib/sitio";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITIO}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITIO}/registro`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${SITIO}/login`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITIO}/privacidad`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITIO}/terminos`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
