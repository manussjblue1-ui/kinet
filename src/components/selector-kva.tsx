"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export const OPCIONES_KVA_POR_DEFECTO = [7.5, 10, 13, 15, 20, 22, 30, 33, 40, 50, 60];

export function SelectorKva({
  valorInicial,
  name = "kva",
  compacto = false,
}: {
  valorInicial?: number | null;
  name?: string;
  compacto?: boolean;
}) {
  const [opciones, setOpciones] = useState<number[]>(OPCIONES_KVA_POR_DEFECTO);

  // Las capacidades son configurables por organización (ver Configuración); se
  // leen acá directamente (en vez de recibirlas por props) para no tener que
  // pasarlas a través de 3-4 niveles de componentes hasta llegar a este selector.
  useEffect(() => {
    let vigente = true;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("configuracion").select("capacidades_kva").single();
      const lista = data?.capacidades_kva;
      if (vigente && Array.isArray(lista) && lista.length > 0) setOpciones(lista);
    })();
    return () => {
      vigente = false;
    };
  }, []);

  const esEstandar = valorInicial != null && opciones.includes(valorInicial);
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
        {opciones.map((v) => (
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
