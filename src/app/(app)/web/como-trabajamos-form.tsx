"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import { pasosContenidoSchema } from "@/lib/validaciones/landing-contenido";
import { SubidaImagenLanding } from "./subida-imagen-landing";
import { revalidarLanding } from "./revalidar-landing";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

export function ComoTrabajamosForm({ fila, urlActual }: { fila: FilaLanding; urlActual: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const pasos = fila.pasos_trabajo.length === 3 ? fila.pasos_trabajo : [{ titulo: "", descripcion: "" }, { titulo: "", descripcion: "" }, { titulo: "", descripcion: "" }];

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const datos = new FormData(evento.currentTarget);
    const nuevos = [0, 1, 2].map((i) => ({
      titulo: String(datos.get(`titulo-${i}`) ?? ""),
      descripcion: String(datos.get(`descripcion-${i}`) ?? ""),
    }));
    const validado = pasosContenidoSchema.safeParse(nuevos);
    if (!validado.success) return setError(validado.error.issues[0]?.message ?? "Revisá los 3 pasos");

    setGuardando(true);
    const { error: errorDb } = await createClient()
      .from("landing_contenido")
      .update({ pasos_trabajo: validado.data, actualizado_en: new Date().toISOString() })
      .eq("id", fila.id);
    setGuardando(false);

    if (errorDb) {
      setError("No se pudo guardar");
      toast.error("No se pudo guardar \"Cómo trabajamos\"");
      return;
    }
    toast.success("\"Cómo trabajamos\" actualizado");
    await revalidarLanding();
    router.refresh();
  }

  async function guardarImagen(ruta: string) {
    const { error: errorDb } = await createClient().from("landing_contenido").update({ como_trabajamos_imagen_path: ruta }).eq("id", fila.id);
    if (errorDb) throw new Error("Se subió la imagen pero no se pudo guardar la referencia");
    await revalidarLanding();
    router.refresh();
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold text-marino">Cómo trabajamos</h2>

      <SubidaImagenLanding
        rutaBase={`${fila.organizacion_id}/como-trabajamos`}
        urlActual={urlActual}
        etiqueta="Subir foto técnica"
        ladoMaximoPx={1600}
        onSubida={guardarImagen}
      />

      <form onSubmit={guardar} className="space-y-4">
        {pasos.map((paso, indice) => (
          <div key={indice} className="space-y-2 rounded-lg border border-slate-100 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-texto-secundario">Paso {indice + 1}</p>
            <label className="block space-y-1 text-sm font-medium text-marino">
              Título
              <input name={`titulo-${indice}`} defaultValue={paso.titulo} maxLength={120} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
            </label>
            <label className="block space-y-1 text-sm font-medium text-marino">
              Descripción
              <textarea name={`descripcion-${indice}`} defaultValue={paso.descripcion} rows={2} maxLength={300} className="w-full rounded-lg border border-slate-200 p-2 text-sm" />
            </label>
          </div>
        ))}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={guardando} className="flex min-h-[44px] items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">
          {guardando ? "Guardando..." : "Guardar pasos"}
        </button>
      </form>
    </section>
  );
}
