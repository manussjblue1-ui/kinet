"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { formatearGs } from "@/lib/calculo/formato";
import { calculoSchema } from "@/lib/validaciones/calculadora";
import type { CalculoItem } from "@/lib/supabase/types";
import { confirmarEliminar } from "@/lib/ui/confirmar";

export interface ClienteOpcionCalculadora {
  id: string;
  nombre: string;
}

interface CotizacionOpcion {
  id: string;
  codigo: string;
  estado: string;
  total_gs: number;
}

interface CalculoGuardado {
  id: string;
  nombre: string | null;
  items: CalculoItem[];
  total_gs: number;
  cotizacion_id: string | null;
  creado_en: string;
}

type Vista = "nuevo" | "guardados";

export function PanelCalculadora({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const [clientes, setClientes] = useState<ClienteOpcionCalculadora[]>([]);
  const clientesCargados = useRef(false);
  const [vista, setVista] = useState<Vista>("nuevo");
  const [items, setItems] = useState<CalculoItem[]>([]);
  const [modo, setModo] = useState<"manual" | "material">("manual");
  const [descripcionInput, setDescripcionInput] = useState("");
  const [montoInput, setMontoInput] = useState("");
  const [costoInput, setCostoInput] = useState("");
  const [gananciaPctInput, setGananciaPctInput] = useState("");
  const [incluirIva, setIncluirIva] = useState(false);
  const [nombre, setNombre] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [cotizaciones, setCotizaciones] = useState<CotizacionOpcion[] | null>(null);
  const [cargandoCotizaciones, setCargandoCotizaciones] = useState(false);
  const [cotizacionId, setCotizacionId] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [guardados, setGuardados] = useState<CalculoGuardado[] | null>(null);
  const [cargandoGuardados, setCargandoGuardados] = useState(false);
  const [codigosPorCotizacion, setCodigosPorCotizacion] = useState<Map<string, string>>(new Map());
  const [expandidoId, setExpandidoId] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  // La calculadora vive en el layout compartido (montada en toda la app), pero la lista de
  // clientes solo hace falta si el usuario realmente la abre — antes se traía en el server
  // component del layout y pesaba en cada navegación, la use o no.
  useEffect(() => {
    if (!abierto || clientesCargados.current) return;
    clientesCargados.current = true;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("clientes").select("id, nombre").eq("activo", true).order("nombre").limit(500);
      setClientes(data ?? []);
    })();
  }, [abierto]);

  const subtotal = items.reduce((acc, i) => acc + i.montoGs, 0);
  const ivaGs = incluirIva ? Math.round(subtotal * 0.1) : 0;
  const totalFinal = subtotal + ivaGs;

  const costoNum = Number(costoInput) || 0;
  const gananciaPctNum = Number(gananciaPctInput) || 0;
  const gananciaGsPreview = Math.round(costoNum * (gananciaPctNum / 100));
  const precioFinalPreview = costoNum + gananciaGsPreview;

  if (!abierto) return null;

  function agregarItem() {
    const monto = Math.round(Number(montoInput));
    if (!monto || monto <= 0) return;
    setItems((prev) => [...prev, { descripcion: descripcionInput.trim(), montoGs: monto }]);
    setDescripcionInput("");
    setMontoInput("");
  }

  function agregarMaterial() {
    if (!costoNum || costoNum <= 0 || precioFinalPreview <= 0) return;
    setItems((prev) => [
      ...prev,
      {
        descripcion: descripcionInput.trim(),
        montoGs: precioFinalPreview,
        costoGs: costoNum,
        gananciaPct: gananciaPctNum,
      },
    ]);
    setDescripcionInput("");
    setCostoInput("");
    setGananciaPctInput("");
  }

  function quitarItem(indice: number) {
    setItems((prev) => prev.filter((_, i) => i !== indice));
  }

  function limpiarTodo() {
    setItems([]);
    setModo("manual");
    setCostoInput("");
    setGananciaPctInput("");
    setIncluirIva(false);
    setNombre("");
    setClienteId("");
    setCotizaciones(null);
    setCotizacionId("");
    setError(null);
    setEditandoId(null);
  }

  async function manejarCambioCliente(nuevoClienteId: string) {
    setClienteId(nuevoClienteId);
    setCotizaciones(null);
    setCotizacionId("");
    if (!nuevoClienteId) return;

    setCargandoCotizaciones(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("cotizaciones")
      .select("id, codigo, estado, total_gs")
      .eq("cliente_id", nuevoClienteId)
      .order("fecha", { ascending: false })
      .limit(20);
    setCotizaciones(data ?? []);
    setCargandoCotizaciones(false);
  }

  async function guardar() {
    setError(null);
    const parseo = calculoSchema.safeParse({
      nombre,
      cotizacionId: cotizacionId || undefined,
      items,
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setGuardando(true);
    const supabase = createClient();
    const datos = {
      cotizacion_id: parseo.data.cotizacionId ?? null,
      nombre: parseo.data.nombre || null,
      items: parseo.data.items,
      total_gs: totalFinal,
    };
    const { error: errorDb } = editandoId
      ? await supabase.from("calculos").update(datos).eq("id", editandoId)
      : await supabase.from("calculos").insert(datos);
    setGuardando(false);

    if (errorDb) {
      setError(editandoId ? "No se pudo actualizar el cálculo" : "No se pudo guardar el cálculo");
      return;
    }

    const eraEdicion = editandoId !== null;
    limpiarTodo();
    await abrirGuardados();
    if (eraEdicion) toast.success("Cálculo actualizado");
  }

  /** Reabre un cálculo guardado en la pestaña "Nuevo" para modificarlo. Si estaba
   * vinculado a un presupuesto, hay que reconstruir el cliente a partir de la
   * cotización (los cálculos no guardan el cliente, solo el cotizacion_id). */
  async function cargarParaEditar(g: CalculoGuardado) {
    setEditandoId(g.id);
    setItems(g.items);
    setNombre(g.nombre ?? "");
    setModo("manual");
    setIncluirIva(false);
    setError(null);
    setVista("nuevo");

    if (!g.cotizacion_id) {
      setClienteId("");
      setCotizaciones(null);
      setCotizacionId("");
      return;
    }

    setCargandoCotizaciones(true);
    const supabase = createClient();
    const { data: cotizacionOrigen } = await supabase
      .from("cotizaciones")
      .select("cliente_id")
      .eq("id", g.cotizacion_id)
      .single();

    if (!cotizacionOrigen) {
      setCargandoCotizaciones(false);
      setClienteId("");
      setCotizaciones(null);
      setCotizacionId("");
      return;
    }

    setClienteId(cotizacionOrigen.cliente_id);
    const { data: cotizacionesDelCliente } = await supabase
      .from("cotizaciones")
      .select("id, codigo, estado, total_gs")
      .eq("cliente_id", cotizacionOrigen.cliente_id)
      .order("fecha", { ascending: false })
      .limit(20);
    setCotizaciones(cotizacionesDelCliente ?? []);
    setCotizacionId(g.cotizacion_id);
    setCargandoCotizaciones(false);
  }

  async function abrirGuardados() {
    setVista("guardados");
    setCargandoGuardados(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("calculos")
      .select("id, nombre, items, total_gs, cotizacion_id, creado_en")
      .order("creado_en", { ascending: false })
      .limit(50);
    setGuardados(data ?? []);

    const idsCotizacion = [...new Set((data ?? []).map((c) => c.cotizacion_id).filter((id): id is string => !!id))];
    if (idsCotizacion.length > 0) {
      const { data: cots } = await supabase.from("cotizaciones").select("id, codigo").in("id", idsCotizacion);
      setCodigosPorCotizacion(new Map((cots ?? []).map((c) => [c.id, c.codigo])));
    }
    setCargandoGuardados(false);
  }

  async function eliminarGuardado(id: string) {
    const confirmado = await confirmarEliminar("¿Querés eliminar este cálculo guardado? Esta acción no se puede deshacer.");
    if (!confirmado) return;

    setEliminandoId(id);
    const supabase = createClient();
    const { error } = await supabase.from("calculos").delete().eq("id", id);
    setEliminandoId(null);

    if (error) {
      toast.error("No se pudo eliminar el cálculo");
      return;
    }
    setGuardados((prev) => (prev ?? []).filter((g) => g.id !== id));
    toast.success("Cálculo eliminado");
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <h2 className="text-lg font-bold text-marino">Calculadora</h2>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar calculadora"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-marino hover:bg-slate-100"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            <path d="M18 6 6 18 M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <button
          type="button"
          onClick={() => setVista("nuevo")}
          className={`flex min-h-[40px] items-center rounded-full px-4 text-sm font-medium ${vista === "nuevo" ? "bg-marino text-white" : "bg-slate-100 text-texto-secundario"}`}
        >
          Nuevo
        </button>
        <button
          type="button"
          onClick={abrirGuardados}
          className={`flex min-h-[40px] items-center rounded-full px-4 text-sm font-medium ${vista === "guardados" ? "bg-marino text-white" : "bg-slate-100 text-texto-secundario"}`}
        >
          Guardados
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {vista === "nuevo" ? (
          <div className="mx-auto max-w-md space-y-4">
            {editandoId && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-amarillo/15 px-4 py-2.5 text-sm text-marino">
                <span>Editando un cálculo guardado</span>
                <button type="button" onClick={limpiarTodo} className="font-semibold underline">
                  Cancelar
                </button>
              </div>
            )}
            <div className="rounded-xl bg-marino p-4 text-white">
              {incluirIva ? (
                <>
                  <div className="flex items-center justify-between text-sm text-white/80">
                    <span>Subtotal</span>
                    <span>{formatearGs(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-white/80">
                    <span>IVA (10%)</span>
                    <span>{formatearGs(ivaGs)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between border-t border-white/20 pt-1">
                    <span className="text-sm text-white/80">Total</span>
                    <span className="text-2xl font-bold">{formatearGs(totalFinal)}</span>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-white/80">Total</p>
                  <p className="text-3xl font-bold">{formatearGs(totalFinal)}</p>
                </>
              )}
            </div>

            <label className="flex min-h-[32px] items-center gap-2 text-xs text-texto-secundario">
              <input
                type="checkbox"
                checked={incluirIva}
                onChange={(e) => setIncluirIva(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Agregar IVA (10%) al total final
            </label>

            {items.length > 0 && (
              <ul className="divide-y divide-slate-100 rounded-xl bg-white px-4 shadow-sm">
                {items.map((it, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-marino">{it.descripcion || "Ítem"}</p>
                      {it.costoGs != null && (
                        <p className="truncate text-[11px] text-texto-secundario">
                          Costo {formatearGs(it.costoGs)} + {it.gananciaPct}% gcia.
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-medium text-marino">{formatearGs(it.montoGs)}</span>
                      <button type="button" onClick={() => quitarItem(idx)} aria-label="Quitar ítem" className="text-red-500">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                          <path d="M18 6 6 18 M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModo("manual")}
                className={`flex min-h-[40px] flex-1 items-center justify-center rounded-lg text-sm font-medium ${modo === "manual" ? "bg-marino text-white" : "bg-white text-texto-secundario shadow-sm"}`}
              >
                Ítem manual
              </button>
              <button
                type="button"
                onClick={() => setModo("material")}
                className={`flex min-h-[40px] flex-1 items-center justify-center rounded-lg text-sm font-medium ${modo === "material" ? "bg-marino text-white" : "bg-white text-texto-secundario shadow-sm"}`}
              >
                Material (con ganancia)
              </button>
            </div>

            {modo === "manual" ? (
              <div className="flex gap-2 rounded-xl bg-white p-3 shadow-sm">
                <input
                  value={descripcionInput}
                  onChange={(e) => setDescripcionInput(e.target.value)}
                  placeholder="Descripción (opcional)"
                  className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm"
                />
                <input
                  value={montoInput}
                  onChange={(e) => setMontoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      agregarItem();
                    }
                  }}
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Monto"
                  className="h-11 w-28 shrink-0 rounded-lg border border-slate-200 px-3 text-sm"
                />
                <button
                  type="button"
                  onClick={agregarItem}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amarillo text-marino"
                  aria-label="Agregar ítem"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M12 5v14 M5 12h14" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
                <input
                  value={descripcionInput}
                  onChange={(e) => setDescripcionInput(e.target.value)}
                  placeholder="Descripción del material (opcional)"
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    value={costoInput}
                    onChange={(e) => setCostoInput(e.target.value)}
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Costo"
                    className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm"
                  />
                  <input
                    value={gananciaPctInput}
                    onChange={(e) => setGananciaPctInput(e.target.value)}
                    type="number"
                    min="0"
                    step="1"
                    placeholder="% Ganancia"
                    className="h-11 w-28 shrink-0 rounded-lg border border-slate-200 px-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={agregarMaterial}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amarillo text-marino"
                    aria-label="Agregar material"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M12 5v14 M5 12h14" />
                    </svg>
                  </button>
                </div>
                {costoNum > 0 && (
                  <p className="text-xs text-texto-secundario">
                    Ganancia: <span className="font-medium text-marino">{formatearGs(gananciaGsPreview)}</span> · Precio final:{" "}
                    <span className="font-medium text-marino">{formatearGs(precioFinalPreview)}</span>
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Nombre del cálculo (opcional)"
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
              <select
                value={clienteId}
                onChange={(e) => manejarCambioCliente(e.target.value)}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              >
                <option value="">Vincular a un presupuesto (opcional)...</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              {clienteId && cargandoCotizaciones && <p className="text-xs text-texto-secundario">Buscando presupuestos...</p>}
              {clienteId && !cargandoCotizaciones && cotizaciones && cotizaciones.length > 0 && (
                <select
                  value={cotizacionId}
                  onChange={(e) => setCotizacionId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
                >
                  <option value="">Sin presupuesto específico</option>
                  {cotizaciones.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo} · {formatearGs(c.total_gs)}
                    </option>
                  ))}
                </select>
              )}
              {clienteId && !cargandoCotizaciones && cotizaciones && cotizaciones.length === 0 && (
                <p className="text-xs text-texto-secundario">Este cliente todavía no tiene presupuestos cargados.</p>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex gap-2 pb-4">
              <button
                type="button"
                onClick={guardar}
                disabled={guardando || items.length === 0}
                className="h-11 flex-1 rounded-lg bg-marino text-sm font-semibold text-white disabled:opacity-60"
              >
                {guardando ? "Guardando..." : editandoId ? "Guardar cambios" : "Guardar cálculo"}
              </button>
              {items.length > 0 && (
                <button type="button" onClick={limpiarTodo} className="h-11 rounded-lg px-4 text-sm font-medium text-texto-secundario">
                  Limpiar
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md space-y-2">
            {cargandoGuardados && <p className="py-8 text-center text-sm text-texto-secundario">Cargando...</p>}
            {!cargandoGuardados && guardados && guardados.length === 0 && (
              <p className="py-8 text-center text-sm text-texto-secundario">Todavía no guardaste ningún cálculo.</p>
            )}
            {!cargandoGuardados &&
              guardados?.map((g) => (
                <div key={g.id} className="rounded-xl bg-white shadow-sm">
                  <button
                    type="button"
                    onClick={() => setExpandidoId((prev) => (prev === g.id ? null : g.id))}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-marino">{g.nombre || "Cálculo sin nombre"}</p>
                      <p className="text-xs text-texto-secundario">
                        {new Date(g.creado_en).toLocaleDateString("es-PY")}
                        {g.cotizacion_id && codigosPorCotizacion.has(g.cotizacion_id)
                          ? ` · ${codigosPorCotizacion.get(g.cotizacion_id)}`
                          : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-marino">{formatearGs(g.total_gs)}</span>
                  </button>
                  {expandidoId === g.id && (
                    <div className="border-t border-slate-100 px-4 py-2">
                      <ul className="divide-y divide-slate-100">
                        {g.items.map((it, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                            <div className="min-w-0">
                              <p className="truncate text-texto-secundario">{it.descripcion || "Ítem"}</p>
                              {it.costoGs != null && (
                                <p className="truncate text-[11px] text-texto-secundario/70">
                                  Costo {formatearGs(it.costoGs)} + {it.gananciaPct}% gcia.
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 text-marino">{formatearGs(it.montoGs)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => cargarParaEditar(g)}
                          aria-label="Editar cálculo"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-marino hover:bg-slate-100"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarGuardado(g.id)}
                          disabled={eliminandoId === g.id}
                          aria-label="Eliminar cálculo"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-60"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="M4 7h16 M10 11v6 M14 11v6 M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
