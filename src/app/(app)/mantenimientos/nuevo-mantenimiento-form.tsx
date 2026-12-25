"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { servicioSchema } from "@/lib/validaciones/servicios";

export interface ClienteOpcionMantenimiento {
  id: string;
  nombre: string;
}

export interface UbicacionOpcionMantenimiento {
  id: string;
  clienteId: string;
  etiqueta: string;
}

export interface EquipoOpcionMantenimiento {
  id: string;
  ubicacionId: string;
  etiqueta: string;
}

export function NuevoMantenimientoForm({
  clientes,
  ubicaciones,
  equipos,
}: {
  clientes: ClienteOpcionMantenimiento[];
  ubicaciones: UbicacionOpcionMantenimiento[];
  equipos: EquipoOpcionMantenimiento[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [clienteId, setClienteId] = useState("");
  const [ubicacionId, setUbicacionId] = useState("");
  const [equipoId, setEquipoId] = useState("");
  const [estado, setEstado] = useState<"completado" | "pendiente">("completado");
  const [modeloNuevoEquipo, setModeloNuevoEquipo] = useState("");
  const [creandoEquipo, setCreandoEquipo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const ubicacionesDelCliente = useMemo(
    () => ubicaciones.filter((u) => u.clienteId === clienteId),
    [ubicaciones, clienteId],
  );
  const equiposDeLaUbicacion = useMemo(
    () =>
      ubicacionId
        ? equipos.filter((e) => e.ubicacionId === ubicacionId)
        : equipos.filter((e) => ubicacionesDelCliente.some((u) => u.id === e.ubicacionId)),
    [equipos, ubicacionId, ubicacionesDelCliente],
  );

  function cerrar() {
    formRef.current?.reset();
    setClienteId("");
    setUbicacionId("");
    setEquipoId("");
    setEstado("completado");
    setModeloNuevoEquipo("");
    setError(null);
    setMostrarForm(false);
  }

  async function crearEquipoRapido() {
    if (!modeloNuevoEquipo.trim() || !ubicacionId) return;
    setCreandoEquipo(true);
    setError(null);
    const supabase = createClient();
    const { data, error: errorDb } = await supabase
      .from("equipos")
      .insert({ ubicacion_id: ubicacionId, modelo: modeloNuevoEquipo.trim() })
      .select("id")
      .single();
    setCreandoEquipo(false);

    if (errorDb || !data) {
      setError("No se pudo crear el equipo");
      return;
    }
    setModeloNuevoEquipo("");
    setEquipoId(data.id);
    router.refresh();
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    if (!clienteId) {
      setError("Elegí un cliente");
      return;
    }

    const equipoIdElegido = equipoId || undefined;
    const parseo = servicioSchema.safeParse({
      ubicacionId: ubicacionId || undefined,
      equipoId: equipoIdElegido,
      tipo: "mantenimiento",
      esReclamo: false,
      estado,
      fecha: formData.get("fecha"),
      descripcion: formData.get("descripcion") ?? "",
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    // "Pendiente" = se agenda para esa fecha: el equipo pasa a tener esa fecha como próximo mantenimiento.
    // "Completado" = ya se hizo hoy/esa fecha; opcionalmente se carga una fecha futura distinta para el próximo.
    const proximoMantenimiento =
      estado === "pendiente" ? parseo.data.fecha : (formData.get("proximoMantenimiento") as string) || "";

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase.from("servicios").insert({
      cliente_id: clienteId,
      ubicacion_id: parseo.data.ubicacionId ?? null,
      equipo_id: parseo.data.equipoId ?? null,
      tipo: "mantenimiento",
      es_reclamo: false,
      estado: parseo.data.estado,
      fecha: parseo.data.fecha,
      descripcion: parseo.data.descripcion || null,
    });

    if (errorDb) {
      setEnviando(false);
      setError("No se pudo registrar el mantenimiento");
      return;
    }

    if (equipoIdElegido && proximoMantenimiento) {
      await supabase.from("equipos").update({ proximo_mantenimiento: proximoMantenimiento }).eq("id", equipoIdElegido);
    }

    setEnviando(false);
    cerrar();
    router.refresh();
  }

  if (!mostrarForm) {
    return (
      <button
        type="button"
        onClick={() => setMostrarForm(true)}
        className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M12 5v14 M5 12h14" />
        </svg>
        Nuevo mantenimiento
      </button>
    );
  }

  return (
    <form ref={formRef} onSubmit={manejarEnvio} className="w-full space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-marino">Nuevo mantenimiento</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={clienteId}
          onChange={(e) => {
            setClienteId(e.target.value);
            setUbicacionId("");
          }}
          required
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="">Elegí un cliente...</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
        <select
          value={ubicacionId}
          onChange={(e) => {
            setUbicacionId(e.target.value);
            setEquipoId("");
          }}
          disabled={ubicacionesDelCliente.length === 0}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="">Sin ubicación específica</option>
          {ubicacionesDelCliente.map((u) => (
            <option key={u.id} value={u.id}>
              {u.etiqueta}
            </option>
          ))}
        </select>
      </div>

      {clienteId && ubicacionesDelCliente.length === 0 && (
        <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
          Este cliente no tiene ubicaciones cargadas. Este registro va a quedar en el historial, pero no va a poder
          asociarse a un equipo ni aparecer en &quot;Próximos&quot; o el Mapa hasta que le cargues una ubicación desde
          su ficha.
        </p>
      )}

      <select
        value={equipoId}
        onChange={(e) => setEquipoId(e.target.value)}
        className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        disabled={equiposDeLaUbicacion.length === 0}
      >
        <option value="">Sin equipo específico</option>
        {equiposDeLaUbicacion.map((e) => (
          <option key={e.id} value={e.id}>
            {e.etiqueta}
          </option>
        ))}
      </select>

      {ubicacionId && equiposDeLaUbicacion.length === 0 && (
        <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          <p>
            Esta ubicación todavía no tiene ningún equipo cargado. Sin un equipo, este mantenimiento no va a aparecer
            en &quot;Próximos&quot; ni en el Mapa. Podés crear uno rápido acá mismo:
          </p>
          <div className="flex gap-2">
            <input
              value={modeloNuevoEquipo}
              onChange={(e) => setModeloNuevoEquipo(e.target.value)}
              placeholder="Modelo (ej.: Generador 15 kVA)"
              className="h-9 flex-1 rounded-lg border border-slate-200 px-2 text-xs text-marino"
            />
            <button
              type="button"
              onClick={crearEquipoRapido}
              disabled={creandoEquipo || !modeloNuevoEquipo.trim()}
              className="h-9 shrink-0 rounded-lg bg-marino px-3 text-xs font-semibold text-white disabled:opacity-60"
            >
              {creandoEquipo ? "Creando..." : "Crear equipo"}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value as "completado" | "pendiente")}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="completado">Completado</option>
          <option value="pendiente">Pendiente</option>
        </select>
        <input
          name="fecha"
          type="date"
          required
          defaultValue={new Date().toISOString().slice(0, 10)}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        />
      </div>

      {estado === "pendiente" && equiposDeLaUbicacion.length > 0 && (
        <p className="text-xs text-texto-secundario">
          Al agendarlo como pendiente, la fecha de arriba va a quedar como el próximo mantenimiento del equipo elegido.
        </p>
      )}

      {estado === "completado" && (
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Próximo mantenimiento (opcional, actualiza el equipo elegido)
          <input name="proximoMantenimiento" type="date" className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-marino" />
        </label>
      )}

      <textarea
        name="descripcion"
        rows={2}
        placeholder="Descripción del mantenimiento"
        className="w-full rounded-lg border border-slate-200 p-3 text-sm"
      />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="h-10 rounded-lg bg-marino px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Guardando..." : "Registrar mantenimiento"}
        </button>
        <button type="button" onClick={cerrar} className="h-10 rounded-lg px-3 text-sm font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}
