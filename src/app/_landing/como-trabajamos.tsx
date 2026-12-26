import { PASOS_TRABAJO } from "@/lib/landing/contenido";
import { MarcadorImagen } from "./marcador-imagen";

export function ComoTrabajamos() {
  return (
    <section className="bg-white py-16 md:py-24" aria-labelledby="titulo-como-trabajamos">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-2 md:gap-12 md:px-6">
        <MarcadorImagen
          icono="M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z"
          etiqueta="Técnico trabajando en un tablero eléctrico"
          className="aspect-[4/3] w-full"
        />

        <div>
          <h2 id="titulo-como-trabajamos" className="text-3xl font-bold text-marino sm:text-4xl">
            Cómo trabajamos
          </h2>

          <ol className="mt-8 space-y-0">
            {PASOS_TRABAJO.map((paso, indice) => (
              <li key={paso.numero} className="relative flex gap-4 pb-8 last:pb-0">
                {indice < PASOS_TRABAJO.length - 1 && (
                  <span aria-hidden="true" className="absolute left-5 top-11 h-full w-0.5 bg-slate-200" />
                )}
                <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-marino text-sm font-bold text-white">
                  {paso.numero}
                </span>
                <div className="pt-1.5">
                  <p className="font-semibold text-marino">{paso.titulo}</p>
                  <p className="mt-1 text-sm text-texto-secundario">{paso.descripcion}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
