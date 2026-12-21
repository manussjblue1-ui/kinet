"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export const ITEMS_NAV = [
  {
    href: "/cotizaciones",
    etiqueta: "Cotizaciones",
    icono: (
      <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M13 3v5h5 M9 13h6 M9 17h6" />
    ),
  },
  {
    href: "/clientes",
    etiqueta: "Clientes",
    icono: (
      <path d="M17 20a4 4 0 0 0-10 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M19 20a3 3 0 0 0-2.3-3.9 M16.3 4.2a4 4 0 0 1 0 7.6" />
    ),
  },
  {
    href: "/catalogo",
    etiqueta: "Catálogo",
    icono: <path d="M4 5h16 M4 10h16 M4 15h10 M4 20h7" />,
  },
  {
    href: "/mantenimientos",
    etiqueta: "Mantenimientos",
    icono: <path d="M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z" />,
  },
  {
    href: "/egresos",
    etiqueta: "Egresos",
    icono: <path d="M12 2v20 M17 7a5 5 0 0 0-5-2c-2.5 0-5 1.2-5 3.5S9.5 12 12 12s5 1.2 5 3.5-2.5 3.5-5 3.5a5 5 0 0 1-5-2" />,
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
] as const;

function Icono({ children }: { children: ReactNode }) {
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

export function NavBarraInferior({ esAdmin }: { esAdmin: boolean }) {
  const items = ITEMS_NAV.filter((item) => esAdmin || !("soloAdmin" in item && item.soloAdmin));
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navegación principal"
    >
      {items.map((item) => (
        <EnlaceInferior key={item.href} href={item.href} etiqueta={item.etiqueta}>
          <Icono>{item.icono}</Icono>
        </EnlaceInferior>
      ))}
    </nav>
  );
}

function EnlaceInferior({ href, etiqueta, children }: { href: string; etiqueta: string; children: ReactNode }) {
  const activo = useActivo(href);
  return (
    <Link
      href={href}
      className={`flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs font-medium ${
        activo ? "text-marino" : "text-texto-secundario"
      }`}
      aria-current={activo ? "page" : undefined}
    >
      {children}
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
