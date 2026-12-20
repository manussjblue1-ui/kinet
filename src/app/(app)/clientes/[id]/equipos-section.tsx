"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { equipoSchema } from "@/lib/validaciones/equipos";

export interface EquipoFila {
  id: string;
  marca: string | null;
  modelo: string | null;
  kva: number | null;
  numero_serie: string | null;
  fecha_instalacion: string | null;
  proximo_mantenimiento: string | null;
}

export function EquiposSection({
  ubicacionId,
  equipos,
  esAdmin,
}: {
  ubicacionId: string;
  equipos: EquipoFila[];
  esAdmin: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const kvaRaw = formData.get("kva");
    const parseo = equipoSchema.safeParse({
      marca: formData.get("marca") ?? "",
      modelo: formData.get("modelo"),
      kva: kvaRaw ? Number(kvaRaw) : undefined,
      numeroSerie: formData.get("numeroSerie") ?? "",
      fechaInstalacion: formData.get("fechaInstalacion") ?? "",
      proximoMantenimiento: formData.get("proximoMantenimiento") ?? "",
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase.from("equipos").insert({
      ubicacion_id: ubicacionId,
      marca: parseo.data.marca || null,
      modelo: parseo.data.modelo,
      kva: parseo.data.kva ?? null,
      numero_serie: parseo.data.numeroSerie || null,
      fecha_instalacion: parseo.data.fechaInstalacion || null,
      proximo_mantenimiento: parseo.data.proximoMantenimiento || null,
    });
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar el equipo");

    formRef.current?.reset();
    setMostrarForm(false);
    router.refresh();
  }

  async function quitar(equipoId: string) {
    const supabase = createClient();
    await supabase.from("equipos").delete().eq("id", equipoId);
    router.refresh();
  }

  return (
    <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
      {equipos.length > 0 && (
        <ul className="space-y-1.5">
          {equipos.map((equipo) => (
            <li key={equipo.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="truncate font-medium text-marino">
                  {[equipo.marca, equipo.modelo].filter(Boolean).join(" ") || "Equipo"}
                  {equipo.kva ? ` · ${equipo.kva} kVA` : ""}
                </p>
                <p className="truncate text-texto-secundario">
                  {equipo.numero_serie ? `N° serie: ${equipo.numero_serie}` : ""}
                  {equipo.proximo_mantenimiento ? ` · Próx. mantenimiento: ${equipo.proximo_mantenimiento}` : ""}
                </p>
              </div>
              {esAdmin && (
                <button
                  type="button"
                  onClick={() => quitar(equipo.id)}
                  className="shrink-0 rounded-md px-2 py-1 font-medium text-red-600 hover:bg-red-50"
                >
                  Quitar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {mostrarForm ? (
        <form ref={formRef} onSubmit={manejarEnvio} className="space-y-2 rounded-lg bg-slate-50 p-3">
          <div className="grid grid-cols-2 gap-2">
            <input name="marca" placeholder="Marca" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
            <input name="modelo" placeholder="Modelo" required className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              name="kva"
              type="number"
              step="0.1"
              min="0"
              placeholder="kVA"
              className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
            />
            <input name="numeroSerie" placeholder="N° de serie" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
              Instalación
              <input name="fechaInstalacion" type="date" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
            </label>
            <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
              Próx. mantenimiento
              <input name="proximoMantenimiento" type="date" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={enviando}
              className="h-9 rounded-lg bg-marino px-4 text-xs font-semibold text-white disabled:opacity-60"
            >
              {enviando ? "Guardando..." : "Guardar equipo"}
            </button>
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setMostrarForm(true)}
          className="rounded-lg px-2 py-1 text-xs font-medium text-marino hover:bg-slate-50"
        >
          + Agregar equipo
        </button>
      )}
    </div>
  );
}
