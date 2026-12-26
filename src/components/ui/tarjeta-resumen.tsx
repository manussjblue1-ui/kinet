import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Tarjeta compacta de resumen (conteo + etiqueta) que funciona como filtro rápido:
 * enlaza a `href` y, si ya está activa, enlaza a `hrefActivo` para "desactivarse".
 * Reutilizable en otros dashboards (Finanzas, Catálogo, Mantenimientos) más adelante.
 */
export function TarjetaResumen({
  valor,
  etiqueta,
  icono,
  color,
  activa,
  href,
  hrefActivo,
}: {
  valor: number;
  etiqueta: string;
  icono: ReactNode;
  color: "marino" | "info" | "exito" | "error";
  activa: boolean;
  href: string;
  hrefActivo: string;
}) {
  const colorTexto = {
    marino: "text-marino",
    info: "text-info",
    exito: "text-exito",
    error: "text-error",
  }[color];

  return (
    <Link
      href={activa ? hrefActivo : href}
      aria-pressed={activa}
      className={`flex min-h-[44px] flex-col gap-0.5 rounded-xl bg-white px-3 py-2.5 shadow-sm transition ${
        activa ? "ring-2 ring-marino" : "hover:bg-slate-50"
      }`}
    >
      <span className={`flex items-center gap-1.5 text-xs font-medium ${colorTexto}`}>
        {icono}
        {etiqueta}
      </span>
      <span className="text-xl font-bold text-marino">{valor}</span>
    </Link>
  );
}
