"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { confirmarEliminar } from "@/lib/ui/confirmar";
import { servicioSchema } from "@/lib/validaciones/servicios";
import { FormCobro } from "@/components/finanzas/form-cobro";
import { FormEgreso, type CategoriaEgresoOpcion } from "@/components/finanzas/form-egreso";
import { FotosServicio, type FotoServicio } from "./fotos-servicio";

export interface ServicioFila {
  id: string;
  tipo: "instalacion" | "mantenimiento" | "reparacion" | "diagnostico" | "otro";
  estado: "pendiente" | "en_curso" | "completado" | "cancelado";
  fecha: string;
  descripcion: string | null;
  es_reclamo: boolean;
  equipo_id: string | null;
  ubicacion_id: string | null;
}

export interface EquipoOpcion {
  id: string;
  ubicacionId: string;
  etiqueta: string;
}

export interface UbicacionOpcionServicio {
  id: string;
  etiqueta: string;
}

export const ETIQUETA_TIPO: Record<ServicioFila["tipo"], string> = {
  instalacion: "Instalación",
  mantenimiento: "Mantenimiento",
  reparacion: "Reparación",
  diagnostico: "Diagnóstico",
  otro: "Otro",
};

export const ETIQUETA_ESTADO: Record<ServicioFila["estado"], string> = {
  pendiente: "Pendiente",
  en_curso: "En curso",
  completado: "Completado",
  cancelado: "Cancelado",
};

export const ESTILO_ESTADO: Record<ServicioFila["estado"], string> = {
  pendiente: "bg-slate-100 text-slate-600",
  en_curso: "bg-blue-100 text-blue-700",
  completado: "bg-green-100 text-green-700",
  cancelado: "bg-red-100 text-red-700",
};

interface ValoresServicio {
  ubicacionId: string;
  equipoId: string;
  tipo: ServicioFila["tipo"];
  estado: ServicioFila["estado"];
  fecha: string;
  esReclamo: boolean;
  descripcion: string;
}

/** Comparte los campos entre "Registrar servicio" (alta) y "Editar" (un servicio existente) — ver mismo patrón en ubicacion-form.tsx. */
function FormularioServicio({
  ubicaciones,
  equipos,
  valoresIniciales,
  enviando,
  error,
  textoBoton,
  onGuardar,
  onCancelar,
}: {
  ubicaciones: UbicacionOpcionServicio[];
  equipos: EquipoOpcion[];
  valoresIniciales?: ValoresServicio;
  enviando: boolean;
  error: string | null;
  textoBoton: string;
  onGuardar: (evento: FormEvent<HTMLFormElement>) => void;
  onCancelar: () => void;
}) {
  const [ubicacionId, setUbicacionId] = useState(valoresIniciales?.ubicacionId ?? "");
  const equiposDeLaUbicacion = useMemo(
    () => equipos.filter((e) => !ubicacionId || e.ubicacionId === ubicacionId),
    [equipos, ubicacionId],
  );

  return (
    <form onSubmit={onGuardar} className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <select
          name="ubicacionId"
          value={ubicacionId}
          onChange={(e) => setUbicacionId(e.target.value)}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        >
          <option value="">Sin ubicación específica</option>
          {ubicaciones.map((u) => (
            <option key={u.id} value={u.id}>
              {u.etiqueta}
            </option>
          ))}
        </select>
        <select
          name="equipoId"
          defaultValue={valoresIniciales?.equipoId ?? ""}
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
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <select name="tipo" defaultValue={valoresIniciales?.tipo ?? "mantenimiento"} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm">
          <option value="instalacion">Instalación</option>
          <option value="mantenimiento">Mantenimiento</option>
          <option value="reparacion">Reparación</option>
          <option value="diagnostico">Diagnóstico</option>
          <option value="otro">Otro</option>
        </select>
        <select name="estado" defaultValue={valoresIniciales?.estado ?? "completado"} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm">
          <option value="pendiente">Pendiente</option>
          <option value="en_curso">En curso</option>
          <option value="completado">Completado</option>
          <option value="cancelado">Cancelado</option>
        </select>
        <input
          name="fecha"
          type="date"
          required
          defaultValue={valoresIniciales?.fecha ?? new Date().toISOString().slice(0, 10)}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
        />
      </div>

      <label className="flex min-h-[44px] items-center gap-2 text-sm text-marino">
        <input type="checkbox" name="esReclamo" defaultChecked={valoresIniciales?.esReclamo ?? false} className="h-5 w-5 rounded border-slate-300" />
        Es un reclamo
      </label>

      <textarea
        name="descripcion"
        rows={2}
        defaultValue={valoresIniciales?.descripcion ?? ""}
        placeholder="Descripción del servicio"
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
          {enviando ? "Guardando..." : textoBoton}
        </button>
        <button type="button" onClick={onCancelar} className="h-10 rounded-lg px-3 text-sm font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function leerDatosFormulario(evento: FormEvent<HTMLFormElement>) {
  const formData = new FormData(evento.currentTarget);
  return servicioSchema.safeParse({
    ubicacionId: (formData.get("ubicacionId") as string) || undefined,
    equipoId: (formData.get("equipoId") as string) || undefined,
    tipo: formData.get("tipo"),
    esReclamo: formData.get("esReclamo") === "on",
    estado: formData.get("estado"),
    fecha: formData.get("fecha"),
    descripcion: formData.get("descripcion") ?? "",
  });
}

export function ServiciosSection({
  clienteId,
  organizacionId,
  ubicaciones,
  equipos,
  servicios,
  categorias,
  fotosPorServicio,
}: {
  clienteId: string;
  organizacionId: string;
  ubicaciones: UbicacionOpcionServicio[];
  equipos: EquipoOpcion[];
  servicios: ServicioFila[];
  categorias: CategoriaEgresoOpcion[];
  fotosPorServicio: Record<string, FotoServicio[]>;
}) {
  const router = useRouter();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [accionAbierta, setAccionAbierta] = useState<{ servicioId: string; tipo: "cobro" | "gasto" } | null>(null);

  const mapaEquipos = useMemo(() => new Map(equipos.map((e) => [e.id, e.etiqueta])), [equipos]);
  const mapaUbicaciones = useMemo(() => new Map(ubicaciones.map((u) => [u.id, u.etiqueta])), [ubicaciones]);

  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const parseo = leerDatosFormulario(evento);
    if (!parseo.success) return setError(parseo.error.issues[0]?.message ?? "Datos inválidos");

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase.from("servicios").insert({
      cliente_id: clienteId,
      ubicacion_id: parseo.data.ubicacionId ?? null,
      equipo_id: parseo.data.equipoId ?? null,
      tipo: parseo.data.tipo,
      es_reclamo: parseo.data.esReclamo,
      estado: parseo.data.estado,
      fecha: parseo.data.fecha,
      descripcion: parseo.data.descripcion || null,
    });
    setEnviando(false);

    if (errorDb) return setError("No se pudo registrar el servicio");

    setMostrarForm(false);
    router.refresh();
  }

  async function guardarEdicion(servicioId: string, evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const parseo = leerDatosFormulario(evento);
    if (!parseo.success) return setError(parseo.error.issues[0]?.message ?? "Datos inválidos");

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase
      .from("servicios")
      .update({
        ubicacion_id: parseo.data.ubicacionId ?? null,
        equipo_id: parseo.data.equipoId ?? null,
        tipo: parseo.data.tipo,
        es_reclamo: parseo.data.esReclamo,
        estado: parseo.data.estado,
        fecha: parseo.data.fecha,
        descripcion: parseo.data.descripcion || null,
      })
      .eq("id", servicioId);
    setEnviando(false);

    if (errorDb) return setError("No se pudo actualizar el servicio");

    setEditandoId(null);
    toast.success("Servicio actualizado");
    router.refresh();
  }

  async function eliminar(servicioId: string) {
    const confirmado = await confirmarEliminar(
      "¿Querés eliminar este servicio? Se eliminan también sus fotos y los cobros registrados sobre él — esta acción no se puede deshacer.",
    );
    if (!confirmado) return;

    setEliminandoId(servicioId);
    const supabase = createClient();
    const { error: errorDb } = await supabase.from("servicios").delete().eq("id", servicioId);
    setEliminandoId(null);

    if (errorDb) {
      toast.error("No se pudo eliminar el servicio");
      return;
    }
    toast.success("Servicio eliminado");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-marino">Servicios realizados</h2>

      {servicios.length === 0 ? (
        <p className="text-sm text-texto-secundario">Todavía no hay servicios registrados.</p>
      ) : (
        <ul className="space-y-2">
          {servicios.map((s) =>
            editandoId === s.id ? (
              <li key={s.id}>
                <FormularioServicio
                  ubicaciones={ubicaciones}
                  equipos={equipos}
                  valoresIniciales={{
                    ubicacionId: s.ubicacion_id ?? "",
                    equipoId: s.equipo_id ?? "",
                    tipo: s.tipo,
                    estado: s.estado,
                    fecha: s.fecha,
                    esReclamo: s.es_reclamo,
                    descripcion: s.descripcion ?? "",
                  }}
                  enviando={enviando}
                  error={error}
                  textoBoton="Guardar cambios"
                  onGuardar={(evento) => guardarEdicion(s.id, evento)}
                  onCancelar={() => {
                    setEditandoId(null);
                    setError(null);
                  }}
                />
              </li>
            ) : (
              <li key={s.id} className="rounded-xl bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-marino">
                    {ETIQUETA_TIPO[s.tipo]}
                    {s.es_reclamo ? " · Reclamo" : ""}
                  </p>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_ESTADO[s.estado]}`}>
                      {ETIQUETA_ESTADO[s.estado]}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditandoId(s.id)}
                      aria-label="Editar servicio"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-marino hover:bg-slate-100"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                        <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => eliminar(s.id)}
                      disabled={eliminandoId === s.id}
                      aria-label="Eliminar servicio"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                        <path d="M4 7h16 M10 11v6 M14 11v6 M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
                      </svg>
                    </button>
                  </div>
                </div>
                <p className="text-xs text-texto-secundario">
                  {new Date(s.fecha).toLocaleDateString("es-PY")}
                  {s.equipo_id && mapaEquipos.has(s.equipo_id) ? ` · ${mapaEquipos.get(s.equipo_id)}` : ""}
                  {s.ubicacion_id && mapaUbicaciones.has(s.ubicacion_id) ? ` · ${mapaUbicaciones.get(s.ubicacion_id)}` : ""}
                </p>
                {s.descripcion && <p className="mt-1 text-sm text-marino">{s.descripcion}</p>}

                <FotosServicio
                  servicioId={s.id}
                  organizacionId={organizacionId}
                  fotosIniciales={fotosPorServicio[s.id] ?? []}
                />

                {accionAbierta?.servicioId === s.id ? (
                  <div className="mt-2">
                    {accionAbierta.tipo === "cobro" ? (
                      <FormCobro servicioId={s.id} onListo={() => setAccionAbierta(null)} />
                    ) : (
                      <FormEgreso servicioId={s.id} categorias={categorias} onListo={() => setAccionAbierta(null)} />
                    )}
                  </div>
                ) : (
                  <div className="mt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setAccionAbierta({ servicioId: s.id, tipo: "cobro" })}
                      className="text-xs font-medium text-marino hover:underline"
                    >
                      + Registrar cobro
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccionAbierta({ servicioId: s.id, tipo: "gasto" })}
                      className="text-xs font-medium text-marino hover:underline"
                    >
                      + Registrar gasto
                    </button>
                  </div>
                )}
              </li>
            ),
          )}
        </ul>
      )}

      {mostrarForm ? (
        <FormularioServicio
          ubicaciones={ubicaciones}
          equipos={equipos}
          enviando={enviando}
          error={error}
          textoBoton="Registrar servicio"
          onGuardar={crear}
          onCancelar={() => {
            setMostrarForm(false);
            setError(null);
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setMostrarForm(true)}
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-dashed border-marino/40 text-sm font-medium text-marino hover:bg-white"
        >
          + Registrar servicio
        </button>
      )}
    </div>
  );
}
