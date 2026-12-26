import { ICONOS_PROYECTOS } from "@/lib/landing/contenido";
import { ImagenOMarcador } from "./imagen-o-marcador";

export function Proyectos({ descripcion, imagenesUrls }: { descripcion: string; imagenesUrls: (string | null)[] }) {
  return (
    <section id="proyectos" className="bg-background py-16 md:py-24" aria-labelledby="titulo-proyectos">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="titulo-proyectos" className="text-3xl font-bold text-marino sm:text-4xl">
            Nuestros proyectos
          </h2>
          <p className="mt-3 text-base text-texto-secundario">{descripcion}</p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {ICONOS_PROYECTOS.map((icono, indice) => (
            <ImagenOMarcador
              key={indice}
              url={imagenesUrls[indice] ?? null}
              icono={icono}
              etiqueta="Proyecto realizado por KINET EAS"
              className="aspect-[4/3] w-full"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
