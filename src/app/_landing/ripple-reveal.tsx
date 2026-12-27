"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * Entrada tipo "ripple" (onda de agua) solo para el contenido del Hero: arranca
 * distorsionado y se asienta hasta quedar nítido. Hecho a mano con un filtro SVG
 * (feTurbulence + feDisplacementMap) animado por rAF — sin librerías de pago ni
 * dependencias nuevas. El atributo scale arranca en 0 en el markup (así el
 * servidor y cualquier usuario sin JS ven el contenido nítido de entrada, sin
 * parpadeos); la animación solo la agrega este efecto, y se salta por completo
 * si el usuario prefiere menos movimiento.
 */
export function RippleReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const idBase = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filtroId = `ripple-${idBase}`;
  const turbulenciaRef = useRef<SVGFETurbulenceElement>(null);
  const desplazamientoRef = useRef<SVGFEDisplacementMapElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const turbulencia = turbulenciaRef.current;
    const desplazamiento = desplazamientoRef.current;
    if (!turbulencia || !desplazamiento) return;

    const duracionMs = 1300;
    const escalaInicial = 90;
    let inicio: number | null = null;
    let cuadro: number;

    function paso(marca: number) {
      if (inicio === null) inicio = marca;
      const progreso = Math.min(1, (marca - inicio) / duracionMs);
      const facilitado = 1 - Math.pow(1 - progreso, 3);
      desplazamiento!.setAttribute("scale", (escalaInicial * (1 - facilitado)).toFixed(2));
      turbulencia!.setAttribute("baseFrequency", (0.008 + facilitado * 0.004).toFixed(4));
      if (progreso < 1) cuadro = requestAnimationFrame(paso);
    }

    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, []);

  return (
    <>
      <svg aria-hidden="true" className="absolute h-0 w-0">
        <defs>
          <filter id={filtroId} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence ref={turbulenciaRef} type="fractalNoise" numOctaves={2} seed={7} baseFrequency={0.008} result="turbulencia" />
            <feDisplacementMap ref={desplazamientoRef} in="SourceGraphic" in2="turbulencia" scale={0} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      {/* className (p.ej. clases de grid) va acá, en el mismo nodo que el filtro —
          si se envolviera en un div extra, se rompería un layout de grid/flex
          porque los hijos reales dejarían de ser hijos directos del contenedor. */}
      <div className={className} style={{ filter: `url(#${filtroId})` }}>
        {children}
      </div>
    </>
  );
}
