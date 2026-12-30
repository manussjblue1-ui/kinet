"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";

export function CapacidadesForm({ organizacionId, valores }: { organizacionId: string; valores: number[] }) {
  const router = useRouter();
  const [lista, setLista] = useState<number[]>(valores);
  const [nuevoValor, setNuevoValor] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function agregar() {
    const numero = Number(nuevoValor);
    if (!numero || numero <= 0) return;
    if (!lista.includes(numero)) setLista((prev) => [...prev, numero].sort((a, b) => a - b));
    setNuevoValor("");
  }

  function quitar(valor: number) {
    setLista((prev) => prev.filter((v) => v !== valor));
  }

  async function guardar() {
    setError(null);
    if (lista.length === 0) {
      setError("Agregá al menos una capacidad");
      return;
    }

    setGuardando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase
      .from("configuracion")
      .update({ capacidades_kva: lista })
      .eq("organizacion_id", organizacionId);
    setGuardando(false);

    if (errorDb) return setError("No se pudo guardar");

    toast.success("Capacidades actualizadas");
    router.refresh();
  }

  return (
    <div className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-marino">Capacidades estándar de equipos (kVA)</h2>
        <p className="mt-1 text-xs text-texto-secundario">
          Aparecen como opciones rápidas al cargar un equipo nuevo, en vez de escribir la potencia a mano cada vez.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {lista.length === 0 && <p className="text-sm text-texto-secundario">Sin capacidades cargadas.</p>}
        {lista.map((v) => (
          <span key={v} className="flex items-center gap-1.5 rounded-full bg-slate-100 py-1.5 pl-3 pr-2 text-sm font-medium text-marino">
            {v} kVA
            <button
              type="button"
              onClick={() => quitar(v)}
              aria-label={`Quitar ${v} kVA`}
              className="flex h-5 w-5 items-center justify-center rounded-full text-texto-secundario hover:bg-slate-200 hover:text-red-600"
            >
              ✕
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={nuevoValor}
          onChange={(e) => setNuevoValor(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              agregar();
            }
          }}
          type="number"
          step="0.1"
          min="0"
          placeholder="Ej.: 25"
          className="h-11 w-32 rounded-lg border border-slate-200 px-3 text-base"
        />
        <button type="button" onClick={agregar} className="h-11 rounded-lg bg-slate-100 px-4 text-sm font-semibold text-marino">
          Agregar
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={guardar}
        disabled={guardando}
        className="h-11 rounded-lg bg-marino px-6 text-sm font-semibold text-white disabled:opacity-60"
      >
        {guardando ? "Guardando..." : "Guardar cambios"}
      </button>
    </div>
  );
}
