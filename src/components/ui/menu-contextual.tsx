"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Menú "⋮" accesible para acciones secundarias de una fila (editar/eliminar), evitando
 * mostrar esos enlaces siempre visibles. Se cierra solo al elegir una opción o tocar afuera. */
export function MenuContextual({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    function manejarClickFuera(evento: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(evento.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("mousedown", manejarClickFuera);
    return () => document.removeEventListener("mousedown", manejarClickFuera);
  }, [abierto]);

  return (
    <div ref={contenedorRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={etiqueta}
        aria-expanded={abierto}
        className="flex h-9 w-9 items-center justify-center rounded-full text-texto-secundario hover:bg-slate-100 hover:text-marino"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
          <circle cx="12" cy="5" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="12" cy="19" r="1.6" />
        </svg>
      </button>

      {abierto && (
        <div
          onClick={() => setAbierto(false)}
          className="absolute right-0 top-full z-20 mt-1 w-40 rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function ItemMenuContextual({
  onClick,
  children,
  peligroso = false,
}: {
  onClick: () => void;
  children: ReactNode;
  peligroso?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[44px] w-full items-center px-4 text-sm font-medium hover:bg-slate-50 ${
        peligroso ? "text-error" : "text-marino"
      }`}
    >
      {children}
    </button>
  );
}
