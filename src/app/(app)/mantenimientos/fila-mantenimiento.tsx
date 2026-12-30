"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { confirmarEliminar } from "@/lib/ui/confirmar";
import { clasificarUrgencia, describirDias, type UrgenciaMantenimiento } from "@/lib/calculo/mantenimiento";

const ESTILO_URGENCIA: Record<UrgenciaMantenimiento, string> = {
  vencido: "bg-red-100 text-red-700",
  proximo: "bg-amber-100 text-amber-700",
  cercano: "bg-slate-100 text-slate-600",
  lejano: "bg-slate-100 text-slate-600",
};

export function FilaMantenimiento({
  equipoId,
  nombreEquipo,
  proximoMantenimiento,
  hoy,
}: {
  equipoId: string;
  nombreEquipo: string;
  proximoMantenimiento: string;
  hoy: string;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [fecha, setFecha] = useState(proximoMantenimiento);
  const [enviando, setEnviando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const urgencia = clasificarUrgencia(proximoMantenimiento, hoy);

  async function guardar() {
    if (!fecha) return;
    setEnviando(true);
    setError(null);
    const supabase = createClient();
    const { error: errorDb } = await supabase.from("equipos").update({ proximo_mantenimiento: fecha }).eq("id", equipoId);
    setEnviando(false);
    if (errorDb) return setError("No se pudo actualizar");
    setEditando(false);
    router.refresh();
  }

  async function eliminarEquipo() {
    const confirmado = await confirmarEliminar(
      `¿Querés eliminar el equipo "${nombreEquipo}"? Su historial de servicios se conserva, pero deja de estar vinculado a este equipo — esta acción no se puede deshacer.`,
    );
    if (!confirmado) return;

    setEliminando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase.from("equipos").delete().eq("id", equipoId);
    setEliminando(false);

    if (errorDb) {
      toast.error("No se pudo eliminar el equipo");
      return;
    }
    toast.success("Equipo eliminado");
    router.refresh();
  }

  if (editando) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-2 text-sm"
        />
        <button
          type="button"
          onClick={guardar}
          disabled={enviando}
          className="h-9 rounded-lg bg-marino px-3 text-xs font-semibold text-white disabled:opacity-60"
        >
          Guardar
        </button>
        <button type="button" onClick={() => setEditando(false)} className="text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_URGENCIA[urgencia]}`}>
        {describirDias(proximoMantenimiento, hoy)}
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setEditando(true)}
          aria-label="Actualizar fecha de mantenimiento"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-marino hover:bg-slate-100"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={eliminarEquipo}
          disabled={eliminando}
          aria-label="Eliminar equipo"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M4 7h16 M10 11v6 M14 11v6 M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
