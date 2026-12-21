"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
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
  const formRef = useRef<HTMLFormElement>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [ubicacionId, setUbicacionId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [accionAbierta, setAccionAbierta] = useState<{ servicioId: string; tipo: "cobro" | "gasto" } | null>(null);

  const equiposDeLaUbicacion = useMemo(
    () => equipos.filter((e) => !ubicacionId || e.ubicacionId === ubicacionId),
    [equipos, ubicacionId],
  );
  const mapaEquipos = useMemo(() => new Map(equipos.map((e) => [e.id, e.etiqueta])), [equipos]);
  const mapaUbicaciones = useMemo(() => new Map(ubicaciones.map((u) => [u.id, u.etiqueta])), [ubicaciones]);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = servicioSchema.safeParse({
      ubicacionId: (formData.get("ubicacionId") as string) || undefined,
      equipoId: (formData.get("equipoId") as string) || undefined,
      tipo: formData.get("tipo"),
      esReclamo: formData.get("esReclamo") === "on",
      estado: formData.get("estado"),
      fecha: formData.get("fecha"),
      descripcion: formData.get("descripcion") ?? "",
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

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

    formRef.current?.reset();
    setUbicacionId("");
    setMostrarForm(false);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-marino">Servicios realizados</h2>

      {servicios.length === 0 ? (
        <p className="text-sm text-texto-secundario">Todavía no hay servicios registrados.</p>
      ) : (
        <ul className="space-y-2">
          {servicios.map((s) => (
            <li key={s.id} className="rounded-xl bg-white px-4 py-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-marino">
                  {ETIQUETA_TIPO[s.tipo]}
                  {s.es_reclamo ? " · Reclamo" : ""}
                </p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_ESTADO[s.estado]}`}>
                  {ETIQUETA_ESTADO[s.estado]}
                </span>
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
          ))}
        </ul>
      )}

      {mostrarForm ? (
        <form ref={formRef} onSubmit={manejarEnvio} className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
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
            <select name="equipoId" className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm" disabled={equiposDeLaUbicacion.length === 0}>
              <option value="">Sin equipo específico</option>
              {equiposDeLaUbicacion.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <select name="tipo" defaultValue="mantenimiento" className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm">
              <option value="instalacion">Instalación</option>
              <option value="mantenimiento">Mantenimiento</option>
              <option value="reparacion">Reparación</option>
              <option value="diagnostico">Diagnóstico</option>
              <option value="otro">Otro</option>
            </select>
            <select name="estado" defaultValue="completado" className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm">
              <option value="pendiente">Pendiente</option>
              <option value="en_curso">En curso</option>
              <option value="completado">Completado</option>
              <option value="cancelado">Cancelado</option>
            </select>
            <input
              name="fecha"
              type="date"
              required
              defaultValue={new Date().toISOString().slice(0, 10)}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>

          <label className="flex min-h-[44px] items-center gap-2 text-sm text-marino">
            <input type="checkbox" name="esReclamo" className="h-5 w-5 rounded border-slate-300" />
            Es un reclamo
          </label>

          <textarea
            name="descripcion"
            rows={2}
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
              {enviando ? "Guardando..." : "Registrar servicio"}
            </button>
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="h-10 rounded-lg px-3 text-sm font-medium text-texto-secundario"
            >
              Cancelar
            </button>
          </div>
        </form>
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
