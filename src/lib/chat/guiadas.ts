/** Respuestas preparadas del chat mientras la IA está apagada: se elige por palabras clave, sin enviar nada a ningún servicio. */
export type Guiada = { claves: string[]; respuesta: string };

export const SIN_RESPUESTA = "Eso prefiero que lo conteste una persona. Toca \"Continuar en WhatsApp\" y lo vemos.";

const normal = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Gana la primera de la lista que coincida: van de lo más específico a lo más general.
 *  Las claves se comparan contra el inicio de cada palabra, sin acentos. */
export function responder(pregunta: string, guiadas: Guiada[]): string {
  const texto = ` ${normal(pregunta).replace(/[^a-z0-9]+/g, " ")} `;
  return guiadas.find((g) => g.claves.some((c) => texto.includes(` ${normal(c)}`)))?.respuesta ?? SIN_RESPUESTA;
}
