"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { MarcadorMantenimiento } from "@/components/mapa/mapa-mantenimientos";

const MapaMantenimientos = dynamic(() => import("@/components/mapa/mapa-mantenimientos"), {
  ssr: false,
  loading: () => <div className="h-[260px] w-full animate-pulse rounded-xl bg-slate-100" />,
});

const ALTO_CHICO = 260;
const ALTO_EXPANDIDO = 520;

export function MapaMantenimientosCliente({ marcadores }: { marcadores: MarcadorMantenimiento[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [expandido, setExpandido] = useState(false);

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return marcadores;
    return marcadores.filter((m) => m.clienteNombre.toLowerCase().includes(texto));
  }, [marcadores, busqueda]);

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar cliente en el mapa..."
          className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-marino focus:ring-2 focus:ring-marino/20"
        />
        <button
          type="button"
          onClick={() => setExpandido((v) => !v)}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-medium text-marino shadow-sm"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            {expandido ? (
              <path d="M9 3v4a1 1 0 0 1-1 1H4 M15 3v4a1 1 0 0 0 1 1h4 M9 21v-4a1 1 0 0 0-1-1H4 M15 21v-4a1 1 0 0 1 1-1h4" />
            ) : (
              <path d="M3 9V5a1 1 0 0 1 1-1h4 M21 9V5a1 1 0 0 0-1-1h-4 M3 15v4a1 1 0 0 0 1 1h4 M21 15v4a1 1 0 0 1-1 1h-4" />
            )}
          </svg>
          {expandido ? "Achicar" : "Expandir"}
        </button>
      </div>

      {busqueda && (
        <p className="text-xs text-texto-secundario">
          {filtrados.length} de {marcadores.length} equipos
        </p>
      )}

      <MapaMantenimientos marcadores={filtrados} alto={expandido ? ALTO_EXPANDIDO : ALTO_CHICO} />
    </div>
  );
}
