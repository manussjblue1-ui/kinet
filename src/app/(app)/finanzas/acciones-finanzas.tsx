"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { FormCobro } from "@/components/finanzas/form-cobro";
import { FormEgreso, type CategoriaEgresoOpcion } from "@/components/finanzas/form-egreso";

export interface ClienteOpcionFinanzas {
  id: string;
  nombre: string;
}

export interface CuentaOpcionFinanzas {
  id: string;
  nombre: string;
}

interface ServicioOpcion {
  id: string;
  tipo: string;
  fecha: string;
  estado: string;
}

type TipoServicio = "instalacion" | "mantenimiento" | "reparacion" | "diagnostico" | "otro";

const ETIQUETA_TIPO: Record<string, string> = {
  instalacion: "Instalación",
  mantenimiento: "Mantenimiento",
  reparacion: "Reparación",
  diagnostico: "Diagnóstico",
  otro: "Otro",
};

export function AccionesFinanzas({
  clientes,
  categorias,
  cuentas = [],
}: {
  clientes: ClienteOpcionFinanzas[];
  categorias: CategoriaEgresoOpcion[];
  cuentas?: CuentaOpcionFinanzas[];
}) {
  const router = useRouter();
  const [accion, setAccion] = useState<"ingreso" | "egreso" | null>(null);

  if (!accion) {
    return (
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setAccion("ingreso")}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-exito px-3 text-sm font-semibold text-white shadow-sm active:scale-[0.99]"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
            <path d="M12 5v14 M5 12h14" />
          </svg>
          Nuevo ingreso
        </button>
        <button
          type="button"
          onClick={() => setAccion("egreso")}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-error px-3 text-sm font-semibold text-white shadow-sm active:scale-[0.99]"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0">
            <path d="M12 5v14 M5 12h14" />
          </svg>
          Nuevo egreso
        </button>
      </div>
    );
  }

  if (accion === "egreso") {
    return (
      <FormEgreso
        categorias={categorias}
        cuentas={cuentas}
        onListo={() => {
          setAccion(null);
          router.refresh();
        }}
      />
    );
  }

  return (
    <NuevoIngresoForm clientes={clientes} cuentas={cuentas} onCancelar={() => setAccion(null)} onListo={() => setAccion(null)} />
  );
}

function NuevoIngresoForm({
  clientes,
  cuentas,
  onListo,
  onCancelar,
}: {
  clientes: ClienteOpcionFinanzas[];
  cuentas: CuentaOpcionFinanzas[];
  onListo: () => void;
  onCancelar: () => void;
}) {
  const router = useRouter();
  const [clienteId, setClienteId] = useState("");
  const [servicios, setServicios] = useState<ServicioOpcion[] | null>(null);
  const [servicioId, setServicioId] = useState("");
  const [cargando, setCargando] = useState(false);
  const [tipoNuevoServicio, setTipoNuevoServicio] = useState<TipoServicio>("instalacion");
  const [creandoServicio, setCreandoServicio] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarCambioCliente(nuevoClienteId: string) {
    setClienteId(nuevoClienteId);
    setServicios(null);
    setServicioId("");
    if (!nuevoClienteId) return;

    setCargando(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("servicios")
      .select("id, tipo, fecha, estado")
      .eq("cliente_id", nuevoClienteId)
      .order("fecha", { ascending: false })
      .limit(20);
    setServicios(data ?? []);
    setCargando(false);
  }

  async function crearServicioRapido() {
    if (!clienteId) return;
    setCreandoServicio(true);
    setError(null);
    const supabase = createClient();
    const { data, error: errorDb } = await supabase
      .from("servicios")
      .insert({ cliente_id: clienteId, tipo: tipoNuevoServicio, estado: "completado" })
      .select("id, tipo, fecha, estado")
      .single();
    setCreandoServicio(false);

    if (errorDb || !data) {
      setError("No se pudo crear el servicio");
      return;
    }
    setServicios((prev) => [data, ...(prev ?? [])]);
    setServicioId(data.id);
  }

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-marino">Nuevo ingreso</p>

      <select
        value={clienteId}
        onChange={(e) => manejarCambioCliente(e.target.value)}
        className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
      >
        <option value="">Elegí un cliente...</option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </select>

      {clienteId && cargando && <p className="text-xs text-texto-secundario">Buscando servicios del cliente...</p>}

      {clienteId && !cargando && servicios && servicios.length > 0 && (
        <select
          value={servicioId}
          onChange={(e) => setServicioId(e.target.value)}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="">Elegí a qué servicio corresponde el ingreso...</option>
          {servicios.map((s) => (
            <option key={s.id} value={s.id}>
              {ETIQUETA_TIPO[s.tipo] ?? s.tipo} · {new Date(s.fecha).toLocaleDateString("es-PY")}
            </option>
          ))}
        </select>
      )}

      {clienteId && !cargando && servicios && servicios.length === 0 && (
        <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          <p>Este cliente todavía no tiene ningún servicio cargado. Un ingreso siempre tiene que estar atado a uno — creá uno rápido:</p>
          <div className="flex gap-2">
            <select
              value={tipoNuevoServicio}
              onChange={(e) => setTipoNuevoServicio(e.target.value as TipoServicio)}
              className="h-9 rounded-lg border border-slate-200 px-2 text-xs text-marino"
            >
              {Object.entries(ETIQUETA_TIPO).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={crearServicioRapido}
              disabled={creandoServicio}
              className="h-9 shrink-0 rounded-lg bg-marino px-3 text-xs font-semibold text-white disabled:opacity-60"
            >
              {creandoServicio ? "Creando..." : "Crear servicio"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      {servicioId && (
        <FormCobro
          servicioId={servicioId}
          cuentas={cuentas}
          onListo={() => {
            onListo();
            router.refresh();
          }}
        />
      )}

      {!servicioId && (
        <button type="button" onClick={onCancelar} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
      )}
    </div>
  );
}
