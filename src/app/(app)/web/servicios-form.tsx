"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Database, ServicioLanding } from "@/lib/supabase/types";
import { ORDEN_SERVICIOS } from "@/lib/landing/contenido";
import { serviciosContenidoSchema } from "@/lib/validaciones/landing-contenido";
import { SubidaImagenLanding } from "./subida-imagen-landing";
import { revalidarLanding } from "./revalidar-landing";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

const ETIQUETAS: Record<string, string> = {
  mantenimiento: "Mantenimiento de generadores",
  instalacion: "Instalación y puesta en marcha",
  ats: "Tableros de transferencia (ATS)",
  electrico: "Servicios eléctricos generales",
};

export function ServiciosForm({ fila, urlsActuales }: { fila: FilaLanding; urlsActuales: (string | null)[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const serviciosOrdenados = ORDEN_SERVICIOS.map((id) => {
    const encontrado = fila.servicios.find((s) => s.id === id);
    return { id, titulo: encontrado?.titulo ?? ETIQUETAS[id], descripcion: encontrado?.descripcion ?? "", imagen_path: encontrado?.imagen_path ?? null };
  });

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const datos = new FormData(evento.currentTarget);

    const nuevos = serviciosOrdenados.map((s) => ({
      titulo: String(datos.get(`titulo-${s.id}`) ?? ""),
      descripcion: String(datos.get(`descripcion-${s.id}`) ?? ""),
    }));
    const validado = serviciosContenidoSchema.safeParse(nuevos);
    if (!validado.success) return setError(validado.error.issues[0]?.message ?? "Revisá los 4 servicios");

    const nuevosServicios: ServicioLanding[] = serviciosOrdenados.map((s, indice) => ({
      id: s.id,
      titulo: validado.data[indice].titulo,
      descripcion: validado.data[indice].descripcion,
      imagen_path: s.imagen_path,
    }));

    setGuardando(true);
    const { error: errorDb } = await createClient()
      .from("landing_contenido")
      .update({ servicios: nuevosServicios, actualizado_en: new Date().toISOString() })
      .eq("id", fila.id);
    setGuardando(false);

    if (errorDb) {
      setError("No se pudo guardar");
      toast.error("No se pudieron guardar los servicios");
      return;
    }
    toast.success("Servicios actualizados");
    await revalidarLanding();
    router.refresh();
  }

  async function guardarImagen(servicioId: string, ruta: string) {
    const actualizados: ServicioLanding[] = serviciosOrdenados.map((s) =>
      s.id === servicioId ? { ...s, imagen_path: ruta } : s,
    );
    const { error: errorDb } = await createClient()
      .from("landing_contenido")
      .update({ servicios: actualizados })
      .eq("id", fila.id);
    if (errorDb) throw new Error("Se subió la imagen pero no se pudo guardar la referencia");
    await revalidarLanding();
    router.refresh();
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold text-marino">Servicios</h2>

      <form onSubmit={guardar} className="space-y-5">
        {serviciosOrdenados.map((servicio, indice) => (
          <div key={servicio.id} className="space-y-2 rounded-lg border border-slate-100 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">{ETIQUETAS[servicio.id]}</p>
            <SubidaImagenLanding
              rutaBase={`${fila.organizacion_id}/servicio-${servicio.id}`}
              urlActual={urlsActuales[indice]}
              etiqueta="Subir foto del servicio"
              ladoMaximoPx={1200}
              onSubida={(ruta) => guardarImagen(servicio.id, ruta)}
            />
            <label className="block space-y-1 text-sm font-medium text-marino">
              Título
              <input name={`titulo-${servicio.id}`} defaultValue={servicio.titulo} maxLength={120} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
            </label>
            <label className="block space-y-1 text-sm font-medium text-marino">
              Descripción
              <textarea name={`descripcion-${servicio.id}`} defaultValue={servicio.descripcion} rows={2} maxLength={300} className="w-full rounded-lg border border-slate-200 p-2 text-sm" />
            </label>
          </div>
        ))}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={guardando} className="flex min-h-[44px] items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">
          {guardando ? "Guardando..." : "Guardar servicios"}
        </button>
      </form>
    </section>
  );
}
