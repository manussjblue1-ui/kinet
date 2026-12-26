"use client";

import { useRef, useState } from "react";

/** Input de búsqueda con ícono de lupa y botón de limpiar; pensado para ir dentro de un <form> GET. */
export function Buscador({
  name = "q",
  valorInicial = "",
  placeholder,
}: {
  name?: string;
  valorInicial?: string;
  placeholder: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tieneTexto, setTieneTexto] = useState(valorInicial.length > 0);

  function limpiar() {
    if (!inputRef.current) return;
    inputRef.current.value = "";
    setTieneTexto(false);
    inputRef.current.form?.requestSubmit();
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-texto-secundario" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </span>
      <input
        ref={inputRef}
        type="search"
        name={name}
        defaultValue={valorInicial}
        onChange={(e) => setTieneTexto(e.target.value.length > 0)}
        placeholder={placeholder}
        className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-base outline-none focus-visible:border-marino focus-visible:ring-2 focus-visible:ring-marino/20"
      />
      {tieneTexto && (
        <button
          type="button"
          onClick={limpiar}
          aria-label="Limpiar búsqueda"
          className="absolute inset-y-0 right-1 flex items-center px-2 text-texto-secundario hover:text-marino"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M18 6 6 18 M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
