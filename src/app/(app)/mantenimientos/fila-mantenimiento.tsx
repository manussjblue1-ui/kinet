"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clasificarUrgencia, describirDias, type UrgenciaMantenimiento } from "@/lib/calculo/mantenimiento";

const ESTILO_URGENCIA: Record<UrgenciaMantenimiento, string> = {
  vencido: "bg-red-100 text-red-700",
  proximo: "bg-amber-100 text-amber-700",
  cercano: "bg-slate-100 text-slate-600",
  lejano: "bg-slate-100 text-slate-600",
};

export function FilaMantenimiento({
  equipoId,
  proximoMantenimiento,
  hoy,
}: {
  equipoId: string;
  proximoMantenimiento: string;
  hoy: string;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [fecha, setFecha] = useState(proximoMantenimiento);
  const [enviando, setEnviando] = useState(false);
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
    <div className="flex items-center gap-2">
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_URGENCIA[urgencia]}`}>
        {describirDias(proximoMantenimiento, hoy)}
      </span>
      <button type="button" onClick={() => setEditando(true)} className="text-xs font-medium text-marino hover:underline">
        Actualizar
      </button>
    </div>
  );
}
