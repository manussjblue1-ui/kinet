"use client";

import { useState } from "react";
import { PanelCalculadora, type ClienteOpcionCalculadora } from "./panel-calculadora";

export function BotonFlotanteCalculadora({ clientes }: { clientes: ClienteOpcionCalculadora[] }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label="Abrir calculadora de presupuesto"
        className="fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-amarillo text-marino shadow-lg shadow-black/25 transition-transform active:scale-95"
        style={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M8 6h8" />
          <path d="M8 11h.01 M12 11h.01 M16 11h.01 M8 15h.01 M12 15h.01 M16 15h.01 M8 18h.01 M12 18h.01" />
        </svg>
      </button>
      <PanelCalculadora clientes={clientes} abierto={abierto} onCerrar={() => setAbierto(false)} />
    </>
  );
}
