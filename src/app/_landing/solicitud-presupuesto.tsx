import { FormularioPresupuesto } from "./formulario-presupuesto";
import { RevealAlEntrar } from "./reveal-al-entrar";
import type { ServicioId } from "@/lib/landing/contenido";
import type { ContactoEmpresa, ContenidoLanding } from "./tipos";

export function SolicitudPresupuesto({
  contacto,
  servicios,
  servicioPreseleccionado,
}: {
  contacto: ContactoEmpresa;
  servicios: ContenidoLanding["servicios"];
  servicioPreseleccionado: ServicioId | null;
}) {
  return (
    <section id="contacto" className="relative overflow-hidden bg-marino py-16 md:py-24" aria-labelledby="titulo-contacto">
      <div
        aria-hidden="true"
        className="absolute -top-24 right-0 h-64 w-64 rotate-45 bg-amarillo/10 md:h-96 md:w-96"
      />
      <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 md:grid-cols-2 md:gap-16 md:px-6">
        <RevealAlEntrar efecto="izquierda">
          <h2 id="titulo-contacto" className="text-3xl font-bold text-white sm:text-4xl">
            Solicitá tu <span className="text-amarillo">presupuesto</span> hoy
          </h2>
          <p className="mt-4 text-base text-white/80">
            Contanos qué necesitás y te respondemos a la brevedad por WhatsApp, con atención personalizada.
          </p>
        </RevealAlEntrar>

        {/* key fuerza un remount cuando cambia la preselección: el <select> usa
            defaultValue (no controlado), que solo se aplica al montar. */}
        <RevealAlEntrar efecto="derecha">
          <FormularioPresupuesto
            key={servicioPreseleccionado ?? "sin-preseleccion"}
            contacto={contacto}
            servicios={servicios}
            servicioPreseleccionado={servicioPreseleccionado}
          />
        </RevealAlEntrar>
      </div>
    </section>
  );
}
