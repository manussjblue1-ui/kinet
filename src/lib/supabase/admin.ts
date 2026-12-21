import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

/**
 * Cliente con la service_role key: bypassa RLS a propósito.
 * SOLO para código server-only que de verdad necesita leer/escribir entre
 * organizaciones (hoy: el cron de recordatorios). Nunca importar desde un
 * componente cliente ni desde código que llegue al navegador.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
