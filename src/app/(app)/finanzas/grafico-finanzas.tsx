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
import { EstadoVacio } from "@/components/ui/estado-vacio";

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

export function GraficoFinanzas({ series, error = false }: { series: Record<Rango, PuntoFinanzas[]>; error?: boolean }) {
  const [rango, setRango] = useState<Rango>("dia");
  const datos = useMemo(
    () => series[rango].map((p) => ({ ...p, etiqueta: formatearEtiquetaPeriodo(p.periodo, rango) })),
    [series, rango],
  );
  const sinDatos = !error && datos.every((p) => p.cobrado === 0 && p.costos === 0);

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-sm font-semibold text-marino">Cobrado vs. egresos</h2>
        <select
          value={rango}
          onChange={(e) => setRango(e.target.value as Rango)}
          aria-label="Período del gráfico"
          className="h-9 shrink-0 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-marino outline-none focus-visible:border-marino"
        >
          {RANGOS.map((r) => (
            <option key={r.clave} value={r.clave}>
              {r.etiqueta}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <EstadoVacio
          variante="error"
          titulo="No se pudo cargar el gráfico"
          descripcion="Probá recargar la página en unos segundos."
          icono={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M12 9v4 M12 17h.01 M10.3 3.9 2 18a1 1 0 0 0 .9 1.5h18.2a1 1 0 0 0 .9-1.5L13.7 3.9a1 1 0 0 0-1.7 0Z" />
            </svg>
          }
        />
      ) : sinDatos ? (
        <EstadoVacio
          titulo="Todavía no hay movimientos en este período"
          descripcion="El gráfico va a mostrar datos en cuanto registres cobros o egresos."
          icono={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M4 19h16 M8 19v-6 M13 19v-10 M18 19v-4" />
            </svg>
          }
        />
      ) : (
        <div className="h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos} barGap={2} barCategoryGap="20%" margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={COLOR_GRID} />
              <XAxis
                dataKey="etiqueta"
                tick={{ fontSize: 11, fill: COLOR_EJE }}
                axisLine={{ stroke: COLOR_GRID }}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: COLOR_EJE }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(valor: number) => formatearGsCompacto(valor)}
                width={48}
              />
              <Tooltip content={(props) => <TooltipPersonalizado {...props} />} cursor={{ fill: "rgba(20,40,80,0.05)" }} />
              <Legend wrapperStyle={{ fontSize: 12, color: "#64748b" }} iconType="circle" iconSize={8} />
              <Bar dataKey="cobrado" name="Cobrado" fill={COLOR_COBRADO} radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="costos" name="Egresos" fill={COLOR_COSTOS} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
