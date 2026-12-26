import { Icono } from "./icono";

/**
 * Marcador visual para un espacio de foto que todavía no tenemos (ver nota en
 * contenido.ts). Es deliberadamente una ilustración abstracta — nunca una
 * fotografía de stock — para no insinuar que se trata de un trabajo real de
 * KINET. Reemplazar por <Image> cuando haya material fotográfico propio.
 */
export function MarcadorImagen({
  icono,
  etiqueta,
  className = "",
}: {
  icono: string;
  etiqueta: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-marino to-marino-700 ${className}`}>
      <div
        aria-hidden="true"
        className="absolute -right-8 -top-8 h-32 w-32 rotate-45 bg-amarillo/90"
      />
      <div className="relative flex h-full w-full items-center justify-center p-6">
        <Icono d={icono} className="h-14 w-14 text-white/85 sm:h-16 sm:w-16" />
      </div>
      <span className="sr-only">{etiqueta}</span>
    </div>
  );
}
