import { MarcadorImagen } from "./marcador-imagen";

const ICONOS_PROYECTOS = [
  "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  "M4 7h16 M4 7v10a2 2 0 0 0 2 2h4 M14 19h4a2 2 0 0 0 2-2V7 M9 12l3 3 5-5",
  "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z",
];

export function Proyectos() {
  return (
    <section id="proyectos" className="bg-background py-16 md:py-24" aria-labelledby="titulo-proyectos">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="titulo-proyectos" className="text-3xl font-bold text-marino sm:text-4xl">
            Nuestros proyectos
          </h2>
          <p className="mt-3 text-base text-texto-secundario">
            Estamos reuniendo el registro fotográfico de nuestros trabajos realizados para mostrártelo acá. Mientras tanto,
            contactanos directamente y te compartimos referencias de instalaciones similares a la tuya.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {ICONOS_PROYECTOS.map((icono, indice) => (
            <MarcadorImagen key={indice} icono={icono} etiqueta="Espacio reservado para fotos de proyectos reales" className="aspect-[4/3] w-full" />
          ))}
        </div>
      </div>
    </section>
  );
}
