import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface PerfilActual {
  id: string;
  organizacionId: string;
  rol: "admin" | "operador";
  nombre: string;
}

/**
 * El middleware ya garantiza sesión en toda ruta fuera de / y /admin; acá solo leemos el perfil.
 * Envuelta en cache() de React: el layout y el page.tsx de cada ruta la llaman por separado,
 * y sin esto cada uno disparaba su propia verificación remota de sesión + consulta a `perfiles`
 * (hasta 2 veces por navegación, sumadas a la del middleware). cache() memoiza por request:
 * la segunda llamada reutiliza el resultado de la primera en vez de repetir el trabajo.
 */
export const obtenerPerfilActual = cache(async (): Promise<PerfilActual | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("perfiles")
    .select("id, organizacion_id, rol, nombre")
    .eq("id", user.id)
    .single();
  if (!data) return null;

  return { id: data.id, organizacionId: data.organizacion_id, rol: data.rol, nombre: data.nombre };
});
