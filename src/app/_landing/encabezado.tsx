"use client";

import { useState } from "react";
import Image from "next/image";

const ENLACES_NAV = [
  { href: "#inicio", etiqueta: "Inicio" },
  { href: "#servicios", etiqueta: "Servicios" },
  { href: "#nosotros", etiqueta: "Nosotros" },
  { href: "#proyectos", etiqueta: "Proyectos" },
  { href: "#contacto", etiqueta: "Contacto" },
];

export function Encabezado() {
  const [menuAbierto, setMenuAbierto] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <a href="#inicio" className="flex shrink-0 items-center gap-2" aria-label="KINET EAS — inicio">
          <Image src="/icons/marca.png" alt="" width={32} height={25} priority aria-hidden="true" />
          <span className="text-lg font-bold text-marino">
            KINET <span className="text-amarillo">EAS</span>
          </span>
        </a>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Navegación principal">
          {ENLACES_NAV.map((enlace) => (
            <a key={enlace.href} href={enlace.href} className="text-sm font-medium text-texto-secundario transition-colors hover:text-marino">
              {enlace.etiqueta}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#contacto"
            className="hidden min-h-[40px] items-center rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino shadow-sm transition hover:brightness-95 sm:flex"
          >
            Solicitar presupuesto
          </a>
          <button
            type="button"
            onClick={() => setMenuAbierto((v) => !v)}
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuAbierto}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-marino hover:bg-slate-100 md:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              {menuAbierto ? <path d="M18 6 6 18 M6 6l12 12" /> : <path d="M4 7h16 M4 12h16 M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menuAbierto && (
        <nav className="border-t border-slate-100 bg-white px-4 py-3 md:hidden" aria-label="Navegación móvil">
          <ul className="space-y-1">
            {ENLACES_NAV.map((enlace) => (
              <li key={enlace.href}>
                <a
                  href={enlace.href}
                  onClick={() => setMenuAbierto(false)}
                  className="flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-marino hover:bg-slate-50"
                >
                  {enlace.etiqueta}
                </a>
              </li>
            ))}
            <li className="pt-1">
              <a
                href="#contacto"
                onClick={() => setMenuAbierto(false)}
                className="flex min-h-[44px] items-center justify-center rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino"
              >
                Solicitar presupuesto
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
