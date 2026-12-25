"use client";

import { useState } from "react";

export function BotonPdf({ id, codigo }: { id: string; codigo: string }) {
  const [enlace, setEnlace] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);

  async function generar() {
    setGenerando(true);
    setError(null);
    try {
      const respuesta = await fetch(`/api/cotizaciones/${id}/pdf`, { method: "POST" });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos?.error ?? "Error al generar el PDF");
      setEnlace(datos.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el PDF. Intentá de nuevo.");
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={generar}
        disabled={generando}
        className="flex min-h-[44px] items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {generando ? "Generando PDF..." : "Generar PDF"}
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {enlace && (
        <div className="flex flex-wrap gap-2">
          <a
            href={enlace}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[44px] items-center rounded-lg bg-slate-100 px-4 text-sm font-medium text-marino"
          >
            Ver PDF
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Presupuesto ${codigo} de KINET EAS: ${enlace}`)}`}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-[44px] items-center rounded-lg bg-green-600 px-4 text-sm font-medium text-white"
          >
            Compartir por WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
