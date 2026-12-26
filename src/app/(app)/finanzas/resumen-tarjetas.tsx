"use client";

import { useState, type ReactNode } from "react";
import { formatearGs } from "@/lib/calculo/formato";
import { ControlSegmentado, claseItemSegmentado } from "@/components/ui/control-segmentado";
import { EstadoVacio } from "@/components/ui/estado-vacio";

export interface ResumenPeriodo {
  cobrado: number;
  inversion: number;
  gastos: number;
  ganancia: number;
  cantServicios: number;
}

const PERIODOS = [
  { clave: "hoy", etiqueta: "Hoy" },
  { clave: "semana", etiqueta: "Esta semana" },
  { clave: "mes", etiqueta: "Este mes" },
] as const;

type Periodo = (typeof PERIODOS)[number]["clave"];

function IconoIngreso() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 3v12 M7 10l5 5 5-5 M4 21h16" />
    </svg>
  );
}

function IconoEgreso() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 21V9 M7 14l5-5 5 5 M4 3h16" />
    </svg>
  );
}

function IconoResultado({ signo }: { signo: 1 | 0 | -1 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 ${signo < 0 ? "-scale-y-100" : ""}`}
    >
      <path d="m3 16 6-6 4 4 8-8" />
      <path d="M21 6h-4 M21 6v4" />
    </svg>
  );
}

function IconoServicios() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z" />
    </svg>
  );
}

export function ResumenTarjetas({ datos, error = false }: { datos: Record<Periodo, ResumenPeriodo>; error?: boolean }) {
  const [periodo, setPeriodo] = useState<Periodo>("hoy");
  const r = datos[periodo];
  const signoGanancia: 1 | 0 | -1 = r.ganancia > 0 ? 1 : r.ganancia < 0 ? -1 : 0;
  const colorGanancia = signoGanancia === 1 ? "exito" : signoGanancia === -1 ? "error" : "marino";

  return (
    <div className="space-y-3">
      <ControlSegmentado>
        {PERIODOS.map((p) => (
          <button
            key={p.clave}
            type="button"
            role="tab"
            aria-selected={periodo === p.clave}
            onClick={() => setPeriodo(p.clave)}
            className={claseItemSegmentado(periodo === p.clave)}
          >
            {p.etiqueta}
          </button>
        ))}
      </ControlSegmentado>

      {error ? (
        <EstadoVacio
          variante="error"
          titulo="No se pudieron cargar los indicadores"
          descripcion="Probá recargar la página en unos segundos."
          icono={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M12 9v4 M12 17h.01 M10.3 3.9 2 18a1 1 0 0 0 .9 1.5h18.2a1 1 0 0 0 .9-1.5L13.7 3.9a1 1 0 0 0-1.7 0Z" />
            </svg>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tarjeta etiqueta="Cobrado" valor={formatearGs(r.cobrado)} color="exito" icono={<IconoIngreso />} />
          <Tarjeta
            etiqueta="Egresos"
            valor={formatearGs(r.inversion + r.gastos)}
            color="error"
            icono={<IconoEgreso />}
            detalle={`Material ${formatearGs(r.inversion)} · Operativo ${formatearGs(r.gastos)}`}
          />
          <Tarjeta
            etiqueta={signoGanancia === 1 ? "Ganancia" : signoGanancia === -1 ? "Pérdida" : "Ganancia"}
            valor={formatearGs(Math.abs(r.ganancia))}
            color={colorGanancia}
            icono={<IconoResultado signo={signoGanancia} />}
            valorColoreado
            destacada
          />
          <Tarjeta etiqueta="Servicios" valor={String(r.cantServicios)} color="info" icono={<IconoServicios />} />
        </div>
      )}
    </div>
  );
}

const COLOR_TEXTO = {
  exito: "text-exito",
  error: "text-error",
  info: "text-info",
  marino: "text-marino",
} as const;

function Tarjeta({
  etiqueta,
  valor,
  detalle,
  icono,
  color,
  valorColoreado = false,
  destacada,
}: {
  etiqueta: string;
  valor: string;
  detalle?: string;
  icono: ReactNode;
  color: keyof typeof COLOR_TEXTO;
  valorColoreado?: boolean;
  destacada?: boolean;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 rounded-xl bg-white p-3 shadow-sm sm:p-4 ${destacada ? "ring-1 ring-marino/10" : ""}`}>
      {/* El acento de color va en el ícono/etiqueta; el importe grande queda en tinta neutra
          (salvo Ganancia/Pérdida, donde el color ES la señal: positivo/negativo/cero). */}
      <span className={`flex items-center gap-1.5 truncate text-xs font-medium ${COLOR_TEXTO[color]}`}>
        {icono}
        {etiqueta}
      </span>
      <p className={`truncate text-base font-bold tabular-nums sm:text-xl ${valorColoreado ? COLOR_TEXTO[color] : "text-marino"}`}>{valor}</p>
      {detalle && <p className="text-[11px] leading-tight text-texto-secundario">{detalle}</p>}
    </div>
  );
}
