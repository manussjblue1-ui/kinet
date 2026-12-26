"use client";

import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { comprimirImagen } from "@/lib/imagenes/comprimir";

const TAMANO_MAXIMO_BYTES = 450_000; // margen bajo el límite de 500 KB del bucket "landing"

/** Comprime a WebP (o JPEG si el navegador no soporta WebP) y sube al bucket público
 * "landing". `onSubida` es responsabilidad del formulario que la usa: ahí se persiste
 * la ruta en la columna/posición del jsonb que corresponda. */
export function SubidaImagenLanding({
  rutaBase,
  urlActual,
  etiqueta,
  ladoMaximoPx = 1600,
  onSubida,
}: {
  rutaBase: string; // ej.: "<org>/hero" (sin extensión — la pone comprimirImagen)
  urlActual: string | null;
  etiqueta: string;
  ladoMaximoPx?: number;
  onSubida: (ruta: string) => Promise<void> | void;
}) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    if (!archivo.type.startsWith("image/")) {
      setError("Elegí una imagen");
      return;
    }

    setError(null);
    setSubiendo(true);
    try {
      const { blob, extension } = await comprimirImagen(archivo, TAMANO_MAXIMO_BYTES, ladoMaximoPx);
      const ruta = `${rutaBase}.${extension}`;
      const supabase = createClient();
      const { error: errorSubida } = await supabase.storage
        .from("landing")
        .upload(ruta, blob, { contentType: `image/${extension}`, upsert: true });
      if (errorSubida) throw errorSubida;

      await onSubida(ruta);
      toast.success("Imagen actualizada");
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : "No se pudo subir la imagen";
      setError(mensaje);
      toast.error(mensaje);
    } finally {
      setSubiendo(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="relative h-32 w-full overflow-hidden rounded-lg bg-slate-100">
        {urlActual ? (
          // eslint-disable-next-line @next/next/no-img-element -- miniatura de vista previa dentro del panel admin, no necesita el optimizador
          <img src={urlActual} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-texto-secundario">Sin imagen todavía</div>
        )}
      </div>
      <label className="flex min-h-[40px] w-fit cursor-pointer items-center rounded-lg bg-slate-100 px-3 text-xs font-semibold text-marino hover:bg-slate-200">
        {subiendo ? "Comprimiendo y subiendo..." : etiqueta}
        <input type="file" accept="image/*" className="hidden" onChange={manejarArchivo} disabled={subiendo} />
      </label>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
