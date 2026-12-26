import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

/**
 * Cliente anónimo (clave pública, sin cookies de sesión) para lecturas genuinamente
 * públicas desde un Server Component — hoy solo `landing_contenido` en la landing.
 * A diferencia de `server.ts`, no llama a `cookies()`, así que no fuerza renderizado
 * dinámico: la página puede seguir siendo estática con `revalidate`.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
