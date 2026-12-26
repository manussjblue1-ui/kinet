import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { obtenerPerfilActual } from "@/lib/auth";

/**
 * La landing (/) es estática con revalidate=3600 (rápida para el visitante). Sin esto,
 * un cambio desde el panel Web tardaría hasta 1 hora en verse: el panel llama acá justo
 * después de guardar para que se publique al instante.
 */
export async function POST() {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
