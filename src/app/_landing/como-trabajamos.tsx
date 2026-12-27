import type { PasoLanding } from "@/lib/supabase/types";
import { ICONO_COMO_TRABAJAMOS } from "@/lib/landing/contenido";
import { ImagenOMarcador } from "./imagen-o-marcador";
import { RevealAlEntrar } from "./reveal-al-entrar";

export function ComoTrabajamos({ pasos, imagenUrl }: { pasos: PasoLanding[]; imagenUrl: string | null }) {
  return (
    <section className="bg-white py-16 md:py-24" aria-labelledby="titulo-como-trabajamos">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2 md:gap-12 md:px-6">
        <RevealAlEntrar efecto="izquierda">
          <ImagenOMarcador
            url={imagenUrl}
            icono={ICONO_COMO_TRABAJAMOS}
            etiqueta="Técnico trabajando en un tablero eléctrico"
            className="aspect-[4/3] w-full"
          />
        </RevealAlEntrar>

        <RevealAlEntrar efecto="derecha">
          <h2 id="titulo-como-trabajamos" className="text-3xl font-bold text-marino sm:text-4xl">
            Cómo trabajamos
          </h2>

          <ol className="mt-8 space-y-0">
            {pasos.map((paso, indice) => (
              <li key={paso.titulo} className="relative flex gap-4 pb-8 last:pb-0">
                {indice < pasos.length - 1 && (
                  <span aria-hidden="true" className="absolute left-5 top-11 h-full w-0.5 bg-slate-200" />
                )}
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-marino text-sm font-bold text-white">
                  {indice + 1}
                </span>
                <div className="pt-1.5">
                  <p className="font-semibold text-marino">{paso.titulo}</p>
                  <p className="mt-1 text-sm text-texto-secundario">{paso.descripcion}</p>
                </div>
              </li>
            ))}
          </ol>
        </RevealAlEntrar>
      </div>
    </section>
  );
}
