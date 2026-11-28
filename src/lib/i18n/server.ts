import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { COOKIE_IDIOMA, aIdioma, crearTraductor } from "./traducir";

export const getIdioma = cache(async () => aIdioma((await cookies()).get(COOKIE_IDIOMA)?.value));
export const getT = cache(async () => crearTraductor(await getIdioma()));
