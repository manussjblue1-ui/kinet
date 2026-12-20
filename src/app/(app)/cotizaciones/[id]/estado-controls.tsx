"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Estado = "borrador" | "enviada" | "aceptada" | "rechazada";

const SIGUIENTES: Record<Estado, { estado: Estado; etiqueta: string; estilo: string }[]> = {
  borrador: [{ estado: "enviada", etiqueta: "Marcar como enviada", estilo: "bg-marino text-white" }],
  enviada: [
    { estado: "aceptada", etiqueta: "Marcar como aceptada", estilo: "bg-green-600 text-white" },
    { estado: "rechazada", etiqueta: "Marcar como rechazada", estilo: "bg-red-600 text-white" },
    { estado: "borrador", etiqueta: "Volver a borrador", estilo: "bg-slate-200 text-marino" },
  ],
  aceptada: [{ estado: "borrador", etiqueta: "Volver a borrador", estilo: "bg-slate-200 text-marino" }],
  rechazada: [{ estado: "borrador", etiqueta: "Volver a borrador", estilo: "bg-slate-200 text-marino" }],
};

export function EstadoControls({ id, estado }: { id: string; estado: Estado }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cambiarA(nuevoEstado: Estado) {
    setEnviando(true);
    setError(null);
    const supabase = createClient();
    const cambios: { estado: Estado; enviada_en?: string } = { estado: nuevoEstado };
    if (nuevoEstado === "enviada") cambios.enviada_en = new Date().toISOString();

    const { error: errorDb } = await supabase.from("cotizaciones").update(cambios).eq("id", id);
    setEnviando(false);
    if (errorDb) {
      setError("No se pudo cambiar el estado");
      return;
    }
    router.refresh();
  }

  const opciones = SIGUIENTES[estado];
  if (opciones.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => (
          <button
            key={o.estado}
            type="button"
            disabled={enviando}
            onClick={() => cambiarA(o.estado)}
            className={`flex min-h-[44px] items-center rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${o.estilo}`}
          >
            {o.etiqueta}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
