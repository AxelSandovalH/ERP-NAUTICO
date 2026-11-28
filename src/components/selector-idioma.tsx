"use client";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { COOKIE_IDIOMA, IDIOMAS } from "@/lib/i18n/traducir";

const NOMBRES = { es: "Español", en: "English" } as const;

/** Cambia el idioma de toda la app: se guarda en una cookie por un año y se vuelve a renderizar. */
export function SelectorIdioma({ className = "" }: { className?: string }) {
  const tr = useT();
  const router = useRouter();
  return (
    <div role="group" aria-label={tr("Idioma")} className={`inline-flex gap-1 text-xs font-medium ${className}`}>
      {IDIOMAS.map((i) => (
        <button
          key={i}
          type="button"
          lang={i}
          title={NOMBRES[i]}
          aria-pressed={tr.idioma === i}
          onClick={() => {
            document.cookie = `${COOKIE_IDIOMA}=${i}; path=/; max-age=31536000; samesite=lax`;
            router.refresh();
          }}
          className={`cursor-pointer rounded-md px-2 py-1 uppercase ${tr.idioma === i ? "bg-sky-600 text-white" : "opacity-70 hover:opacity-100"}`}
        >
          {i}
        </button>
      ))}
    </div>
  );
}
