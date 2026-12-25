"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { formatearGs, formatearGsCompacto } from "@/lib/calculo/formato";

export interface PuntoFinanzas {
  periodo: string;
  cobrado: number;
  costos: number;
}

const RANGOS = [
  { clave: "dia", etiqueta: "Últimos 14 días" },
  { clave: "semana", etiqueta: "Últimas 12 semanas" },
  { clave: "mes", etiqueta: "Últimos 12 meses" },
] as const;

type Rango = (typeof RANGOS)[number]["clave"];

const COLOR_COBRADO = "#2a78d6";
const COLOR_COSTOS = "#eb6834";
const COLOR_GRID = "#e1e0d9";
const COLOR_EJE = "#898781";

function formatearEtiquetaPeriodo(periodoIso: string, rango: Rango): string {
  const fecha = new Date(`${periodoIso}T00:00:00`);
  if (rango === "mes") return fecha.toLocaleDateString("es-PY", { month: "short", year: "2-digit" });
  return fecha.toLocaleDateString("es-PY", { day: "2-digit", month: "2-digit" });
}

function TooltipPersonalizado({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-md">
      <p className="mb-1 text-xs text-texto-secundario">{label}</p>
      {payload.map((entrada) => (
        <div key={entrada.dataKey as string} className="flex items-center gap-2 text-sm">
          <span className="inline-block h-2 w-3 rounded-sm" style={{ backgroundColor: entrada.color }} />
          <span className="text-texto-secundario">{entrada.name}</span>
          <span className="ml-auto font-semibold text-marino">{formatearGs(Number(entrada.value ?? 0))}</span>
        </div>
      ))}
    </div>
  );
}

export function GraficoFinanzas({ series }: { series: Record<Rango, PuntoFinanzas[]> }) {
  const [rango, setRango] = useState<Rango>("dia");
  const datos = useMemo(
    () => series[rango].map((p) => ({ ...p, etiqueta: formatearEtiquetaPeriodo(p.periodo, rango) })),
    [series, rango],
  );

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="shrink-0 text-sm font-semibold text-marino">Cobrado vs. egresos</h2>
        <div className="flex min-w-0 gap-1 overflow-x-auto">
          {RANGOS.map((r) => (
            <button
              key={r.clave}
              type="button"
              onClick={() => setRango(r.clave)}
              className={`flex h-9 shrink-0 items-center rounded-full px-3 text-xs font-medium ${
                rango === r.clave ? "bg-marino text-white" : "bg-slate-100 text-texto-secundario"
              }`}
            >
              {r.etiqueta}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} barGap={2} barCategoryGap="20%">
            <CartesianGrid vertical={false} stroke={COLOR_GRID} />
            <XAxis
              dataKey="etiqueta"
              tick={{ fontSize: 11, fill: COLOR_EJE }}
              axisLine={{ stroke: COLOR_GRID }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: COLOR_EJE }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(valor: number) => formatearGsCompacto(valor)}
              width={48}
            />
            <Tooltip content={(props) => <TooltipPersonalizado {...props} />} cursor={{ fill: "rgba(22,43,90,0.04)" }} />
            <Legend wrapperStyle={{ fontSize: 12, color: "#4a5878" }} />
            <Bar dataKey="cobrado" name="Cobrado" fill={COLOR_COBRADO} radius={[4, 4, 0, 0]} maxBarSize={24} />
            <Bar dataKey="costos" name="Egresos" fill={COLOR_COSTOS} radius={[4, 4, 0, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
