"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type EfectoReveal = "subir" | "aparecer" | "izquierda" | "derecha";

const TRANSFORM_OCULTO: Record<EfectoReveal, string> = {
  subir: "translate-y-8",
  aparecer: "",
  izquierda: "-translate-x-8",
  derecha: "translate-x-8",
};

/**
 * Anima la entrada de una sección cuando cruza el viewport (fade + leve
 * desplazamiento). Una sola vez por elemento, no se repite al volver a
 * scrollear hacia arriba — pensado para un sitio corporativo, no para un
 * efecto llamativo que se repita. prefers-reduced-motion ya está cubierto
 * globalmente en globals.css (fuerza transition-duration a ~0).
 */
export function RevealAlEntrar({
  children,
  efecto = "subir",
  retrasoMs = 0,
  className = "",
}: {
  children: ReactNode;
  efecto?: EfectoReveal;
  retrasoMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisible(true);
          observador.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${retrasoMs}ms` : "0ms" }}
      className={`transition-all duration-700 ease-out ${
        visible ? "translate-x-0 translate-y-0 opacity-100" : `opacity-0 ${TRANSFORM_OCULTO[efecto]}`
      } ${className}`}
    >
      {children}
    </div>
  );
}
