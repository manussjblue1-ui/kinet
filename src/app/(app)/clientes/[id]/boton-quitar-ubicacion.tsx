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
      className="flex min-h-[44px] shrink-0 items-center rounded-lg px-3 text-sm font-medium text-red-600 hover:bg-red-50"
    >
      Quitar
    </button>
  );
}
