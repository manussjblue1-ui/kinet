"use client";

import { useState } from "react";
import { formatearGs } from "@/lib/calculo/formato";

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

export function ResumenTarjetas({ datos }: { datos: Record<Periodo, ResumenPeriodo> }) {
  const [periodo, setPeriodo] = useState<Periodo>("hoy");
  const r = datos[periodo];
  const esGanancia = r.ganancia >= 0;

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto">
        {PERIODOS.map((p) => (
          <button
            key={p.clave}
            type="button"
            onClick={() => setPeriodo(p.clave)}
            className={`flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-sm font-medium ${
              periodo === p.clave ? "bg-marino text-white" : "bg-white text-texto-secundario"
            }`}
          >
            {p.etiqueta}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tarjeta etiqueta="Cobrado" valor={formatearGs(r.cobrado)} />
        <Tarjeta
          etiqueta="Egresos"
          valor={formatearGs(r.inversion + r.gastos)}
          detalle={`Material ${formatearGs(r.inversion)} · Operativo ${formatearGs(r.gastos)}`}
        />
        <Tarjeta
          etiqueta={esGanancia ? "▲ Ganancia" : "▼ Pérdida"}
          valor={formatearGs(Math.abs(r.ganancia))}
          colorValor={esGanancia ? "#0ca30c" : "#d03b3b"}
          destacada
        />
        <Tarjeta etiqueta="Servicios" valor={String(r.cantServicios)} />
      </div>
    </div>
  );
}

function Tarjeta({
  etiqueta,
  valor,
  detalle,
  colorValor,
  destacada,
}: {
  etiqueta: string;
  valor: string;
  detalle?: string;
  colorValor?: string;
  destacada?: boolean;
}) {
  return (
    <div className={`min-w-0 rounded-xl bg-white p-3 shadow-sm sm:p-4 ${destacada ? "ring-1 ring-marino/10" : ""}`}>
      <p className="truncate text-xs text-texto-secundario">{etiqueta}</p>
      <p
        className="mt-1 break-words text-base font-semibold text-marino sm:text-xl"
        style={colorValor ? { color: colorValor } : undefined}
      >
        {valor}
      </p>
      {detalle && <p className="mt-1 text-[11px] leading-tight text-texto-secundario">{detalle}</p>}
    </div>
  );
}
