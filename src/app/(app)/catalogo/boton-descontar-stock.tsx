"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export interface ClienteOpcionStock {
  id: string;
  nombre: string;
}

interface CotizacionOpcionStock {
  id: string;
  codigo: string;
}

export function BotonDescontarStock({
  itemId,
  nombre,
  cantidadDisponible,
  clientes,
}: {
  itemId: string;
  nombre: string;
  cantidadDisponible: number;
  clientes: ClienteOpcionStock[];
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const [clienteId, setClienteId] = useState("");
  const [cotizaciones, setCotizaciones] = useState<CotizacionOpcionStock[] | null>(null);
  const [cargandoCotizaciones, setCargandoCotizaciones] = useState(false);
  const [cotizacionId, setCotizacionId] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarCambioCliente(nuevoClienteId: string) {
    setClienteId(nuevoClienteId);
    setCotizaciones(null);
    setCotizacionId("");
    if (!nuevoClienteId) return;
    setCargandoCotizaciones(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("cotizaciones")
      .select("id, codigo")
      .eq("cliente_id", nuevoClienteId)
      .order("fecha", { ascending: false })
      .limit(20);
    setCotizaciones(data ?? []);
    setCargandoCotizaciones(false);
  }

  async function confirmar() {
    setError(null);
    if (cantidad <= 0) {
      setError("La cantidad debe ser mayor a 0");
      return;
    }
    if (cantidad > cantidadDisponible) {
      setError(`Stock insuficiente (disponible: ${cantidadDisponible})`);
      return;
    }
    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase.rpc("descontar_stock", {
      p_item_id: itemId,
      p_cantidad: cantidad,
      p_cotizacion_id: cotizacionId || null,
    });
    setEnviando(false);

    if (errorDb) {
      setError(errorDb.message || "No se pudo descontar el stock");
      return;
    }

    setAbierto(false);
    setCantidad(1);
    setClienteId("");
    setCotizaciones(null);
    setCotizacionId("");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setAbierto((v) => !v);
        }}
        disabled={cantidadDisponible <= 0}
        className="flex h-11 shrink-0 items-center rounded-lg px-3 text-xs font-medium text-marino hover:bg-slate-100 disabled:opacity-40"
      >
        {abierto ? "Cerrar" : "Descontar"}
      </button>

      {abierto && (
        <div className="w-full basis-full space-y-2 border-t border-slate-100 bg-slate-50 p-3">
          <p className="text-xs font-medium text-marino">Descontar stock de &quot;{nombre}&quot;</p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="1"
              max={cantidadDisponible}
              value={cantidad}
              onChange={(e) => setCantidad(Number(e.target.value))}
              className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
            />
            <select
              value={clienteId}
              onChange={(e) => manejarCambioCliente(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
            >
              <option value="">Sin presupuesto</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {clienteId && cargandoCotizaciones && <p className="text-xs text-texto-secundario">Buscando presupuestos...</p>}
          {clienteId && !cargandoCotizaciones && cotizaciones && cotizaciones.length > 0 && (
            <select
              value={cotizacionId}
              onChange={(e) => setCotizacionId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm"
            >
              <option value="">Elegí a qué presupuesto asignarlo...</option>
              {cotizaciones.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.codigo}
                </option>
              ))}
            </select>
          )}
          {clienteId && !cargandoCotizaciones && cotizaciones && cotizaciones.length === 0 && (
            <p className="text-xs text-texto-secundario">Este cliente todavía no tiene presupuestos cargados.</p>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={confirmar}
              disabled={enviando}
              className="h-9 rounded-lg bg-marino px-4 text-xs font-semibold text-white disabled:opacity-60"
            >
              {enviando ? "Descontando..." : "Confirmar"}
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
