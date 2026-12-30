"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { comprimirImagen } from "@/lib/imagenes/comprimir";
import { confirmarEliminar } from "@/lib/ui/confirmar";

const MAXIMO_FOTOS = 6;
const TAMANO_MAXIMO_BYTES = 500_000;

export interface FotoServicio {
  id: string;
  path: string;
  url: string;
}

export function FotosServicio({
  servicioId,
  organizacionId,
  fotosIniciales,
}: {
  servicioId: string;
  organizacionId: string;
  fotosIniciales: FotoServicio[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fotos, setFotos] = useState(fotosIniciales);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subirUnArchivo(archivo: File) {
    const { blob, extension } = await comprimirImagen(archivo, TAMANO_MAXIMO_BYTES);
    const nombreArchivo = `${crypto.randomUUID()}.${extension}`;
    const ruta = `${organizacionId}/${servicioId}/${nombreArchivo}`;

    const supabase = createClient();
    const { error: errorSubida } = await supabase.storage
      .from("servicios")
      .upload(ruta, blob, { contentType: `image/${extension}` });
    if (errorSubida) throw errorSubida;

    const { data: fila, error: errorDb } = await supabase
      .from("archivos")
      .insert({ servicio_id: servicioId, path: ruta, bytes: blob.size })
      .select("id")
      .single();
    if (errorDb || !fila) throw errorDb ?? new Error("No se pudo guardar la foto");

    const { data: firmada } = await supabase.storage.from("servicios").createSignedUrl(ruta, 3600);
    setFotos((prev) => [...prev, { id: fila.id, path: ruta, url: firmada?.signedUrl ?? "" }]);
  }

  /** Cubre tanto "Cámara" (un archivo) como "Galería" (uno o varios) — se suben
   * de a una para no saturar la red ni pisar el estado entre compresiones. */
  async function manejarArchivos(evento: ChangeEvent<HTMLInputElement>) {
    const elegidos = Array.from(evento.target.files ?? []);
    evento.target.value = "";
    if (elegidos.length === 0) return;
    setError(null);

    const noImagenes = elegidos.some((a) => !a.type.startsWith("image/"));
    if (noImagenes) {
      setError("Elegí solo imágenes");
      return;
    }

    const espacioDisponible = MAXIMO_FOTOS - fotos.length;
    const archivos = elegidos.slice(0, espacioDisponible);
    if (elegidos.length > archivos.length) {
      setError(`Solo se subieron ${archivos.length} de ${elegidos.length} fotos (máximo ${MAXIMO_FOTOS} por servicio)`);
    }

    setSubiendo(true);
    for (const archivo of archivos) {
      try {
        await subirUnArchivo(archivo);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No se pudo subir una de las fotos");
      }
    }
    setSubiendo(false);
  }

  async function quitarFoto(foto: FotoServicio) {
    const confirmado = await confirmarEliminar("¿Querés eliminar esta foto?");
    if (!confirmado) return;

    const supabase = createClient();
    await supabase.storage.from("servicios").remove([foto.path]);
    const { error } = await supabase.from("archivos").delete().eq("id", foto.id);
    if (error) {
      toast.error("No se pudo eliminar la foto");
      return;
    }
    setFotos((prev) => prev.filter((f) => f.id !== foto.id));
    toast.success("Foto eliminada");
  }

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex flex-wrap gap-2">
        {fotos.map((foto) => (
          <div key={foto.id} className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada privada, no apta para el optimizador de next/image */}
            <img src={foto.url} alt="Foto del servicio" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => quitarFoto(foto)}
              aria-label="Quitar foto"
              className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white"
            >
              ✕
            </button>
          </div>
        ))}

        {fotos.length < MAXIMO_FOTOS && (
          <>
            <label className="flex h-16 w-16 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-marino/40 text-[11px] font-medium text-marino">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              {subiendo ? "..." : "Cámara"}
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={manejarArchivos}
                disabled={subiendo}
              />
            </label>
            <label className="flex h-16 w-16 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-marino/40 text-[11px] font-medium text-marino">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M3 16l5-5 4 4 3-3 6 6" />
                <circle cx="8.5" cy="8.5" r="1.5" />
              </svg>
              {subiendo ? "..." : "Galería"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={manejarArchivos}
                disabled={subiendo}
              />
            </label>
          </>
        )}
      </div>

      <p className="text-[11px] text-texto-secundario">{fotos.length}/6 fotos</p>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
