import { ATRIBUTOS_CONFIANZA } from "@/lib/landing/contenido";
import { Icono } from "./icono";
import { FranjasDiagonales } from "@/components/franjas-diagonales";

export function PorQueConfiar() {
  return (
    <section id="nosotros" className="relative overflow-hidden bg-marino py-16 md:py-20" aria-labelledby="titulo-confianza">
      <FranjasDiagonales className="absolute inset-y-0 right-0 h-full w-40 opacity-20" />
      <div className="relative mx-auto max-w-6xl px-4 md:px-6">
        <h2 id="titulo-confianza" className="max-w-xl text-3xl font-bold text-white sm:text-4xl">
          Por qué confiar en <span className="text-amarillo">KINET EAS</span>
        </h2>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ATRIBUTOS_CONFIANZA.map((atributo) => (
            <div key={atributo.titulo} className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amarillo/15 text-amarillo">
                <Icono d={atributo.icono} className="h-5 w-5" />
              </span>
              <p className="pt-2 font-medium text-white">{atributo.titulo}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
