"use client";

import { ICONOS_SERVICIO, type ServicioId } from "@/lib/landing/contenido";
import { Icono } from "./icono";
import { ImagenOMarcador } from "./imagen-o-marcador";
import { RevealAlEntrar } from "./reveal-al-entrar";
import type { ContenidoLanding } from "./tipos";

export function Servicios({
  servicios,
  onElegirServicio,
}: {
  servicios: ContenidoLanding["servicios"];
  onElegirServicio: (id: ServicioId) => void;
}) {
  return (
    <section id="servicios" className="bg-background py-16 md:py-24" aria-labelledby="titulo-servicios">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <RevealAlEntrar efecto="subir" className="mx-auto max-w-2xl text-center">
          <h2 id="titulo-servicios" className="text-3xl font-bold text-marino sm:text-4xl">
            Soluciones integrales para tu operación
          </h2>
          <p className="mt-3 text-base text-texto-secundario">
            Desde el mantenimiento preventivo hasta la instalación completa de sistemas de energía.
          </p>
        </RevealAlEntrar>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {servicios.map((servicio, indice) => {
            const icono = ICONOS_SERVICIO[servicio.id as ServicioId] ?? ICONOS_SERVICIO.mantenimiento;
            return (
              <RevealAlEntrar key={servicio.id} efecto="subir" retrasoMs={indice * 80}>
                <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
                  <ImagenOMarcador url={servicio.imagenUrl} icono={icono} etiqueta={servicio.titulo} className="aspect-[4/3] w-full" />
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amarillo/15 text-marino">
                      <Icono d={icono} className="h-5 w-5" />
                    </span>
                    <h3 className="font-semibold text-marino">{servicio.titulo}</h3>
                    <p className="flex-1 text-sm text-texto-secundario">{servicio.descripcion}</p>
                    <button
                      type="button"
                      onClick={() => onElegirServicio(servicio.id as ServicioId)}
                      className="mt-1 flex min-h-[40px] items-center justify-center rounded-lg bg-slate-50 text-sm font-semibold text-marino transition hover:bg-amarillo/20"
                    >
                      Solicitar información
                    </button>
                  </div>
                </div>
              </RevealAlEntrar>
            );
          })}
        </div>
      </div>
    </section>
  );
}
