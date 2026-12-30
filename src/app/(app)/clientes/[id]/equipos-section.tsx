"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { equipoSchema } from "@/lib/validaciones/equipos";
import { SelectorKva } from "@/components/selector-kva";
import { confirmarEliminar } from "@/lib/ui/confirmar";
import { clasificarUrgencia, describirDias } from "@/lib/calculo/mantenimiento";
import { hoyParaguay } from "@/lib/calculo/fechas";

export interface EquipoFila {
  id: string;
  marca: string | null;
  modelo: string | null;
  kva: number | null;
  numero_serie: string | null;
  fecha_instalacion: string | null;
  proximo_mantenimiento: string | null;
}

const ESTILO_URGENCIA = {
  vencido: "bg-red-100 text-red-700",
  proximo: "bg-amber-100 text-amber-700",
  cercano: "bg-slate-100 text-slate-600",
  lejano: "bg-slate-100 text-slate-600",
} as const;

function BadgeMantenimiento({ fecha }: { fecha: string }) {
  const hoy = hoyParaguay();
  const urgencia = clasificarUrgencia(fecha, hoy);
  if (urgencia === "lejano") return <span className="text-texto-secundario">Próx. mantenimiento: {fecha}</span>;
  return (
    <span className={`rounded px-1.5 py-0.5 font-medium ${ESTILO_URGENCIA[urgencia]}`}>
      Mantenimiento: {describirDias(fecha, hoy)}
    </span>
  );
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
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState<EquipoFila | null>(null);

  async function quitar(equipoId: string, nombreEquipo: string) {
    const confirmado = await confirmarEliminar(`¿Querés eliminar el equipo "${nombreEquipo}"?`);
    if (!confirmado) return;

    const supabase = createClient();
    const { error } = await supabase.from("equipos").delete().eq("id", equipoId);
    if (error) {
      toast.error("No se pudo eliminar el equipo");
      return;
    }
    toast.success(`Equipo "${nombreEquipo}" eliminado`);
    router.refresh();
  }

  return (
    <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
      {equipos.length > 0 && (
        <ul className="space-y-1.5">
          {equipos.map((equipo) =>
            editando?.id === equipo.id ? (
              <li key={equipo.id}>
                <FormularioEquipo
                  ubicacionId={ubicacionId}
                  equipoId={equipo.id}
                  valores={equipo}
                  onListo={() => {
                    setEditando(null);
                    router.refresh();
                  }}
                  onCancelar={() => setEditando(null)}
                />
              </li>
            ) : (
              <li key={equipo.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-marino">
                    {[equipo.marca, equipo.modelo].filter(Boolean).join(" ") || "Equipo"}
                    {equipo.kva ? ` · ${equipo.kva} kVA` : ""}
                  </p>
                  <p className="truncate text-texto-secundario">
                    {equipo.numero_serie ? `N° serie: ${equipo.numero_serie}` : ""}
                    {equipo.numero_serie && equipo.proximo_mantenimiento ? " · " : ""}
                    {equipo.proximo_mantenimiento && <BadgeMantenimiento fecha={equipo.proximo_mantenimiento} />}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditando(equipo)}
                    aria-label="Editar equipo"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-marino hover:bg-white"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                      <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  {esAdmin && (
                    <button
                      type="button"
                      onClick={() => quitar(equipo.id, [equipo.marca, equipo.modelo].filter(Boolean).join(" ") || "este equipo")}
                      aria-label="Eliminar equipo"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-red-600 hover:bg-red-50"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                        <path d="M4 7h16 M10 11v6 M14 11v6 M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
                      </svg>
                    </button>
                  )}
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      {mostrarForm ? (
        <FormularioEquipo
          ubicacionId={ubicacionId}
          onListo={() => {
            setMostrarForm(false);
            router.refresh();
          }}
          onCancelar={() => setMostrarForm(false)}
        />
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

function FormularioEquipo({
  ubicacionId,
  equipoId,
  valores,
  onListo,
  onCancelar,
}: {
  ubicacionId: string;
  equipoId?: string;
  valores?: EquipoFila;
  onListo: () => void;
  onCancelar: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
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
    const fila = {
      marca: parseo.data.marca || null,
      modelo: parseo.data.modelo,
      kva: parseo.data.kva ?? null,
      numero_serie: parseo.data.numeroSerie || null,
      fecha_instalacion: parseo.data.fechaInstalacion || null,
      proximo_mantenimiento: parseo.data.proximoMantenimiento || null,
    };

    const { error: errorDb } = equipoId
      ? await supabase.from("equipos").update(fila).eq("id", equipoId)
      : await supabase.from("equipos").insert({ ...fila, ubicacion_id: ubicacionId });
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar el equipo");

    formRef.current?.reset();
    onListo();
  }

  return (
    <form ref={formRef} onSubmit={manejarEnvio} className="space-y-2 rounded-lg bg-slate-50 p-3">
      <div className="grid grid-cols-2 gap-2">
        <input name="marca" placeholder="Marca" defaultValue={valores?.marca ?? ""} className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
        <input
          name="modelo"
          placeholder="Modelo"
          required
          defaultValue={valores?.modelo ?? ""}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <SelectorKva valorInicial={valores?.kva ?? null} compacto />
        <input
          name="numeroSerie"
          placeholder="N° de serie"
          defaultValue={valores?.numero_serie ?? ""}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Instalación
          <input
            name="fechaInstalacion"
            type="date"
            defaultValue={valores?.fecha_instalacion ?? ""}
            className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Próx. mantenimiento
          <input
            name="proximoMantenimiento"
            type="date"
            defaultValue={valores?.proximo_mantenimiento ?? ""}
            className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
          />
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
        <button type="button" onClick={onCancelar} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}
