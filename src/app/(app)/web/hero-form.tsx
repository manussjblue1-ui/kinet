"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import { heroContenidoSchema } from "@/lib/validaciones/landing-contenido";
import { SubidaImagenLanding } from "./subida-imagen-landing";
import { revalidarLanding } from "./revalidar-landing";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

const CAMPO = "h-11 w-full rounded-lg border border-slate-200 px-3 text-base text-marino";

export function HeroForm({ fila, urlActual }: { fila: FilaLanding; urlActual: string | null }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const datos = new FormData(evento.currentTarget);
    const validado = heroContenidoSchema.safeParse({
      heroEtiqueta: datos.get("heroEtiqueta"),
      heroTituloLinea1: datos.get("heroTituloLinea1"),
      heroTituloLinea2: datos.get("heroTituloLinea2"),
      heroDescripcion: datos.get("heroDescripcion"),
    });
    if (!validado.success) return setError(validado.error.issues[0]?.message ?? "Datos inválidos");

    setGuardando(true);
    const { error: errorDb } = await createClient()
      .from("landing_contenido")
      .update({
        hero_etiqueta: validado.data.heroEtiqueta,
        hero_titulo_linea1: validado.data.heroTituloLinea1,
        hero_titulo_linea2: validado.data.heroTituloLinea2,
        hero_descripcion: validado.data.heroDescripcion,
        actualizado_en: new Date().toISOString(),
      })
      .eq("id", fila.id);
    setGuardando(false);

    if (errorDb) {
      setError("No se pudo guardar");
      toast.error("No se pudo guardar el inicio");
      return;
    }
    toast.success("Inicio actualizado");
    await revalidarLanding();
    router.refresh();
  }

  async function guardarImagen(ruta: string) {
    const { error: errorDb } = await createClient().from("landing_contenido").update({ hero_imagen_path: ruta }).eq("id", fila.id);
    if (errorDb) throw new Error("Se subió la imagen pero no se pudo guardar la referencia");
    await revalidarLanding();
    router.refresh();
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold text-marino">Inicio (hero)</h2>

      <SubidaImagenLanding
        rutaBase={`${fila.organizacion_id}/hero`}
        urlActual={urlActual}
        etiqueta="Subir foto del generador"
        ladoMaximoPx={1920}
        onSubida={guardarImagen}
      />

      <form ref={formRef} onSubmit={guardar} className="space-y-3">
        <Campo etiqueta="Etiqueta superior">
          <input name="heroEtiqueta" defaultValue={fila.hero_etiqueta} maxLength={120} className={CAMPO} />
        </Campo>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Título — línea 1">
            <input name="heroTituloLinea1" defaultValue={fila.hero_titulo_linea1} maxLength={60} className={CAMPO} />
          </Campo>
          <Campo etiqueta="Título — línea 2 (resaltada en amarillo)">
            <input name="heroTituloLinea2" defaultValue={fila.hero_titulo_linea2} maxLength={60} className={CAMPO} />
          </Campo>
        </div>
        <Campo etiqueta="Descripción">
          <textarea name="heroDescripcion" defaultValue={fila.hero_descripcion} rows={3} maxLength={400} className="w-full rounded-lg border border-slate-200 p-3 text-base text-marino" />
        </Campo>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={guardando} className="flex min-h-[44px] items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">
          {guardando ? "Guardando..." : "Guardar textos"}
        </button>
      </form>
    </section>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-marino">
      {etiqueta}
      {children}
    </label>
  );
}
