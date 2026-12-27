import type { AtributoLanding } from "@/lib/supabase/types";
import { ICONOS_ATRIBUTO_CONFIANZA } from "@/lib/landing/contenido";
import { Icono } from "./icono";
import { FranjasDiagonales } from "@/components/franjas-diagonales";
import { RevealAlEntrar } from "./reveal-al-entrar";

export function PorQueConfiar({ atributos }: { atributos: AtributoLanding[] }) {
  return (
    <section id="nosotros" className="relative overflow-hidden bg-marino py-16 md:py-20" aria-labelledby="titulo-confianza">
      <FranjasDiagonales className="absolute inset-y-0 right-0 h-full w-40 opacity-20" />
      <div className="relative mx-auto max-w-6xl px-4 md:px-6">
        <RevealAlEntrar efecto="subir">
          <h2 id="titulo-confianza" className="max-w-xl text-3xl font-bold text-white sm:text-4xl">
            Por qué confiar en <span className="text-amarillo">KINET EAS</span>
          </h2>
        </RevealAlEntrar>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {atributos.map((atributo, indice) => (
            <RevealAlEntrar key={atributo.titulo} efecto="subir" retrasoMs={indice * 80}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amarillo/15 text-amarillo">
                  <Icono d={ICONOS_ATRIBUTO_CONFIANZA[indice] ?? ICONOS_ATRIBUTO_CONFIANZA[0]} className="h-5 w-5" />
                </span>
                <p className="pt-2 font-medium text-white">{atributo.titulo}</p>
              </div>
            </RevealAlEntrar>
          ))}
        </div>
      </div>
    </section>
  );
}
