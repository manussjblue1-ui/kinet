import { createClient } from "@/lib/supabase/server";

export interface PerfilActual {
  id: string;
  organizacionId: string;
  rol: "admin" | "operador";
  nombre: string;
}

/** El middleware ya garantiza sesión en toda ruta fuera de / y /admin; acá solo leemos el perfil. */
export async function obtenerPerfilActual(): Promise<PerfilActual | null> {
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
}
