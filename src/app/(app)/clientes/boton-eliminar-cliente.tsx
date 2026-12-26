"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { confirmarEliminar } from "@/lib/ui/confirmar";

export function BotonEliminarCliente({ id, nombre }: { id: string; nombre: string }) {
  const router = useRouter();
  const [eliminando, setEliminando] = useState(false);

  async function eliminar() {
    const confirmado = await confirmarEliminar(
      `¿Querés eliminar a "${nombre}"? Vas a dejar de verlo en la lista, pero se conserva su historial de presupuestos y servicios.`,
    );
    if (!confirmado) return;

    setEliminando(true);
    const supabase = createClient();
    const { error } = await supabase.from("clientes").update({ activo: false }).eq("id", id);
    setEliminando(false);

    if (error) {
      toast.error("No se pudo eliminar el cliente");
      return;
    }
    toast.success(`"${nombre}" eliminado`);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={eliminar}
      disabled={eliminando}
      aria-label={`Eliminar a ${nombre}`}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-60"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
        <path d="M4 7h16 M10 11v6 M14 11v6 M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
      </svg>
    </button>
  );
}
