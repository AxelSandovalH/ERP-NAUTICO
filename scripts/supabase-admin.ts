import { createClient } from "@supabase/supabase-js";

/** Igual que `createAdminClient()` de la app (que solo se puede importar en el servidor de Next): solo para administrar usuarios de Auth. */
export function createAdminClientDeScript() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY en .env");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
