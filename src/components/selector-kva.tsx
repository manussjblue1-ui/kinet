"use client";

import { useState } from "react";

const OPCIONES_KVA = [7.5, 10, 13, 15, 20, 22, 30, 33, 40, 50, 60];

export function SelectorKva({
  valorInicial,
  name = "kva",
  compacto = false,
}: {
  valorInicial?: number | null;
  name?: string;
  compacto?: boolean;
}) {
  const esEstandar = valorInicial != null && OPCIONES_KVA.includes(valorInicial);
  const [modo, setModo] = useState<"lista" | "manual">(valorInicial != null && !esEstandar ? "manual" : "lista");
  const [valorLista, setValorLista] = useState(esEstandar ? String(valorInicial) : "");
  const [valorManual, setValorManual] = useState(!esEstandar && valorInicial != null ? String(valorInicial) : "");

  const valorFinal = modo === "manual" ? valorManual : valorLista;
  const clasesInput = compacto
    ? "h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
    : "h-11 w-full rounded-lg border border-slate-200 px-3 text-base";

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={valorFinal} />
      <select
        value={modo === "manual" ? "manual" : valorLista}
        onChange={(e) => {
          if (e.target.value === "manual") {
            setModo("manual");
          } else {
            setModo("lista");
            setValorLista(e.target.value);
          }
        }}
        className={clasesInput}
      >
        <option value="">kVA (opcional)...</option>
        {OPCIONES_KVA.map((v) => (
          <option key={v} value={v}>
            {v} kVA
          </option>
        ))}
        <option value="manual">Otro (ingresar manualmente)</option>
      </select>
      {modo === "manual" && (
        <input
          type="number"
          step="0.1"
          min="0"
          placeholder="kVA del equipo"
          value={valorManual}
          onChange={(e) => setValorManual(e.target.value)}
          className={clasesInput}
        />
      )}
    </div>
  );
}
