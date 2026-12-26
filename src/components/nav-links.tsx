"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

export const ITEMS_NAV = [
  {
    href: "/cotizaciones",
    etiqueta: "Presupuestos",
    icono: (
      <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M13 3v5h5 M9 13h6 M9 17h6" />
    ),
    principal: true,
  },
  {
    href: "/clientes",
    etiqueta: "Clientes",
    icono: (
      <path d="M17 20a4 4 0 0 0-10 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M19 20a3 3 0 0 0-2.3-3.9 M16.3 4.2a4 4 0 0 1 0 7.6" />
    ),
    principal: true,
  },
  {
    href: "/calendario",
    etiqueta: "Calendario",
    icono: <path d="M8 2v4 M16 2v4 M3 9h18 M4 5h16a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
    principal: true,
  },
  {
    href: "/catalogo",
    etiqueta: "Inventario",
    icono: <path d="M4 5h16 M4 10h16 M4 15h10 M4 20h7" />,
  },
  {
    href: "/mantenimientos",
    etiqueta: "Mantenimientos",
    icono: <path d="M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z" />,
  },
  {
    href: "/finanzas",
    etiqueta: "Finanzas",
    icono: <path d="M4 19h16 M8 19v-6 M13 19v-10 M18 19v-4" />,
    soloAdmin: true,
  },
  {
    href: "/configuracion",
    etiqueta: "Configuración",
    icono: (
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    ),
    soloAdmin: true,
  },
  {
    href: "/web",
    etiqueta: "Web",
    icono: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />,
    soloAdmin: true,
  },
] as const;

export function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6 shrink-0"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function useActivo(href: string) {
  const pathname = usePathname();
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Un ítem por botón: una sola palabra, sin espacio, no se puede partir en varias líneas.
 * Con más de ~4-5 así en una fila, el total no entra en un celular — por eso el resto
 * queda detrás de "Más" en vez de amontonarse. */
function IconoMas() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6 shrink-0"
      aria-hidden="true"
    >
      <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function NavBarraInferior({ esAdmin }: { esAdmin: boolean }) {
  const [masAbierto, setMasAbierto] = useState(false);
  const pathname = usePathname();
  const todos = ITEMS_NAV.filter((item) => esAdmin || !("soloAdmin" in item && item.soloAdmin));
  const principales = todos.filter((item) => "principal" in item && item.principal);
  const resto = todos.filter((item) => !("principal" in item && item.principal));
  const hayActivoEnResto = resto.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <>
      {masAbierto && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={() => setMasAbierto(false)}
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
        />
      )}

      {masAbierto && (
        <div
          className="fixed inset-x-3 z-50 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg md:hidden"
          style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom))" }}
        >
          {resto.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMasAbierto(false)}
              className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium text-marino hover:bg-slate-50"
            >
              <Icono>{item.icono}</Icono>
              {item.etiqueta}
            </Link>
          ))}
        </div>
      )}

      <nav
        className="fixed inset-x-3 z-40 flex items-center justify-around rounded-2xl bg-marino px-1.5 py-2 shadow-lg shadow-black/20 md:hidden"
        style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
        aria-label="Navegación principal"
      >
        {principales.map((item) => (
          <EnlaceInferior
            key={item.href}
            href={item.href}
            etiqueta={item.etiqueta}
            onClick={() => setMasAbierto(false)}
          >
            <Icono>{item.icono}</Icono>
          </EnlaceInferior>
        ))}
        {resto.length > 0 && (
          <button
            type="button"
            onClick={() => setMasAbierto((v) => !v)}
            aria-expanded={masAbierto}
            className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium focus-visible:outline-amarillo ${
              masAbierto || hayActivoEnResto ? "text-white" : "text-white/80"
            }`}
          >
            <span className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${masAbierto || hayActivoEnResto ? "bg-amarillo text-marino" : ""}`}>
              <IconoMas />
            </span>
            Más
          </button>
        )}
      </nav>
    </>
  );
}

function EnlaceInferior({
  href,
  etiqueta,
  children,
  onClick,
}: {
  href: string;
  etiqueta: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  const activo = useActivo(href);
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium focus-visible:outline-amarillo ${
        activo ? "text-white" : "text-white/80"
      }`}
      aria-current={activo ? "page" : undefined}
    >
      <span className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${activo ? "bg-amarillo text-marino" : ""}`}>
        {children}
      </span>
      {etiqueta}
    </Link>
  );
}

export function NavLateral({ esAdmin }: { esAdmin: boolean }) {
  const items = ITEMS_NAV.filter((item) => esAdmin || !("soloAdmin" in item && item.soloAdmin));
  return (
    <nav className="hidden w-60 shrink-0 flex-col gap-1 border-r border-slate-200 bg-white p-4 md:flex" aria-label="Navegación principal">
      {items.map((item) => (
        <EnlaceLateral key={item.href} href={item.href} etiqueta={item.etiqueta}>
          <Icono>{item.icono}</Icono>
        </EnlaceLateral>
      ))}
    </nav>
  );
}

function EnlaceLateral({ href, etiqueta, children }: { href: string; etiqueta: string; children: ReactNode }) {
  const activo = useActivo(href);
  return (
    <Link
      href={href}
      className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
        activo ? "bg-marino text-white" : "text-marino hover:bg-slate-100"
      }`}
      aria-current={activo ? "page" : undefined}
    >
      {children}
      {etiqueta}
    </Link>
  );
}
