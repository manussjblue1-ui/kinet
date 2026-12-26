"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import { proyectosContenidoSchema } from "@/lib/validaciones/landing-contenido";
import { SubidaImagenLanding } from "./subida-imagen-landing";
import { revalidarLanding } from "./revalidar-landing";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

export function ProyectosForm({ fila, urlsActuales }: { fila: FilaLanding; urlsActuales: (string | null)[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const datos = new FormData(evento.currentTarget);
    const validado = proyectosContenidoSchema.safeParse({ proyectosDescripcion: datos.get("proyectosDescripcion") });
    if (!validado.success) return setError(validado.error.issues[0]?.message ?? "Datos inválidos");

    setGuardando(true);
    const { error: errorDb } = await createClient()
      .from("landing_contenido")
      .update({ proyectos_descripcion: validado.data.proyectosDescripcion, actualizado_en: new Date().toISOString() })
      .eq("id", fila.id);
    setGuardando(false);

    if (errorDb) {
      setError("No se pudo guardar");
      toast.error("No se pudo guardar la descripción");
      return;
    }
    toast.success("Proyectos actualizado");
    await revalidarLanding();
    router.refresh();
  }

  async function guardarImagen(indice: number, ruta: string) {
    const actuales = [...fila.proyectos_imagenes];
    actuales[indice] = ruta;
    const { error: errorDb } = await createClient().from("landing_contenido").update({ proyectos_imagenes: actuales }).eq("id", fila.id);
    if (errorDb) throw new Error("Se subió la imagen pero no se pudo guardar la referencia");
    await revalidarLanding();
    router.refresh();
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold text-marino">Proyectos</h2>

      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((indice) => (
          <SubidaImagenLanding
            key={indice}
            rutaBase={`${fila.organizacion_id}/proyecto-${indice}`}
            urlActual={urlsActuales[indice]}
            etiqueta={`Foto ${indice + 1}`}
            ladoMaximoPx={1200}
            onSubida={(ruta) => guardarImagen(indice, ruta)}
          />
        ))}
      </div>

      <form onSubmit={guardar} className="space-y-3">
        <label className="block space-y-1 text-sm font-medium text-marino">
          Descripción
          <textarea name="proyectosDescripcion" defaultValue={fila.proyectos_descripcion} rows={3} maxLength={400} className="w-full rounded-lg border border-slate-200 p-3 text-sm" />
        </label>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={guardando} className="flex min-h-[44px] items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">
          {guardando ? "Guardando..." : "Guardar descripción"}
        </button>
      </form>
    </section>
  );
}
