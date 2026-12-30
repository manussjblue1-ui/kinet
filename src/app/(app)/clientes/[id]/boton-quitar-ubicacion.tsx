"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { confirmarEliminar } from "@/lib/ui/confirmar";

export function BotonQuitarUbicacion({ ubicacionId, nombre }: { ubicacionId: string; nombre: string }) {
  const router = useRouter();

  async function quitar() {
    const confirmado = await confirmarEliminar(
      `¿Querés eliminar la ubicación "${nombre}"? Los equipos cargados ahí también se eliminan.`,
    );
    if (!confirmado) return;

    const supabase = createClient();
    const { error } = await supabase.from("ubicaciones").delete().eq("id", ubicacionId);
    if (error) {
      toast.error("No se pudo eliminar la ubicación");
      return;
    }
    toast.success(`Ubicación "${nombre}" eliminada`);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={quitar}
      aria-label={`Eliminar ubicación "${nombre}"`}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M4 7h16 M10 11v6 M14 11v6 M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
      </svg>
    </button>
  );
}
