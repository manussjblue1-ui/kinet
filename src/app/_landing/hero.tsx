import { Icono } from "./icono";
import { MarcadorImagen } from "./marcador-imagen";
import type { ContactoEmpresa } from "./tipos";
import { construirEnlaceWhatsApp } from "@/lib/validaciones/landing";

export function Hero({ contacto }: { contacto: ContactoEmpresa }) {
  const enlaceWhatsApp = construirEnlaceWhatsApp(contacto.telefono, "Hola KINET EAS, quisiera hacer una consulta.");

  return (
    <section id="inicio" className="relative overflow-hidden bg-marino" aria-label="Presentación">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:gap-6 md:px-6 md:py-24">
        <div className="relative z-10 max-w-xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-amarillo">Generadores · Transferencias · Mantenimiento</p>
          <h1 className="text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl">
            Tu energía
            <br />
            <span className="text-amarillo">siempre operativa</span>
          </h1>
          <p className="mt-5 text-base text-white/80 sm:text-lg">
            Soluciones técnicas en generadores, transferencias automáticas y sistemas eléctricos, con soporte especializado y
            atención personalizada.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#contacto"
              className="flex min-h-[48px] items-center rounded-lg bg-amarillo px-6 text-sm font-semibold text-marino shadow-lg shadow-black/20 transition hover:brightness-95 active:scale-[0.99]"
            >
              Solicitar presupuesto
            </a>
            <a
              href={enlaceWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Icono d="M3 21l1.5-4.5A8 8 0 1 1 8 20L3 21Z M8.5 9.5c0 3 2.5 5.5 5.5 5.5" className="h-5 w-5" />
              Escribinos por WhatsApp
            </a>
          </div>
        </div>

        <div className="relative hidden md:block">
          <MarcadorImagen
            icono="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"
            etiqueta="Generador industrial KINET EAS"
            className="aspect-[4/3] w-full"
          />
        </div>
      </div>

      {/* Corte diagonal amarillo entre el texto y la imagen, visible desde pantallas medianas. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-[38%] hidden w-10 -skew-x-12 bg-amarillo md:block"
      />
    </section>
  );
}
