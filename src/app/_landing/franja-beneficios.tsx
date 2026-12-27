import type { BeneficioLanding } from "@/lib/supabase/types";
import { ICONOS_BENEFICIO } from "@/lib/landing/contenido";
import { Icono } from "./icono";
import { RevealAlEntrar } from "./reveal-al-entrar";

export function FranjaBeneficios({ beneficios }: { beneficios: BeneficioLanding[] }) {
  return (
    <div className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 md:-mt-10 md:px-6">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-slate-100 shadow-lg shadow-black/10 sm:grid-cols-4">
        {beneficios.map((beneficio, indice) => (
          <RevealAlEntrar key={beneficio.titulo} efecto="subir" retrasoMs={indice * 70}>
            <div className="flex flex-col items-center gap-2 bg-white px-3 py-5 text-center sm:px-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amarillo/15 text-marino">
                <Icono d={ICONOS_BENEFICIO[indice] ?? ICONOS_BENEFICIO[0]} className="h-5 w-5" />
              </span>
              <p className="text-xs font-semibold text-marino sm:text-sm">{beneficio.titulo}</p>
            </div>
          </RevealAlEntrar>
        ))}
      </div>
    </div>
  );
}
