"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const TIPOS_PERMITIDOS: Record<string, string> = {
  "image/png": "png",
  "image/webp": "webp",
};
const TAMANO_MAXIMO = 1_048_576; // 1 MB, igual al límite del bucket "empresa"

export function LogoForm({ organizacionId, logoUrl }: { organizacionId: string; logoUrl: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);

  async function manejarArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo) return;
    setError(null);

    const extension = TIPOS_PERMITIDOS[archivo.type];
    if (!extension) {
      setError("Solo se aceptan imágenes PNG o WEBP");
      return;
    }
    if (archivo.size > TAMANO_MAXIMO) {
      setError("El archivo no puede superar 1 MB");
      return;
    }

    setSubiendo(true);
    const supabase = createClient();
    const ruta = `${organizacionId}/logo.${extension}`;
    const { error: errorSubida } = await supabase.storage
      .from("empresa")
      .upload(ruta, archivo, { contentType: archivo.type, upsert: true });

    if (errorSubida) {
      setSubiendo(false);
      setError("No se pudo subir el logo");
      return;
    }

    const { error: errorDb } = await supabase.from("organizaciones").update({ logo_path: ruta }).eq("id", organizacionId);
    setSubiendo(false);

    if (errorDb) return setError("Se subió el archivo pero no se pudo guardar la referencia");

    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-marino">Logo</h2>

      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- imagen privada con URL firmada, no apta para el optimizador de next/image
        <img src={logoUrl} alt="Logo de la empresa" className="h-20 w-20 rounded-lg border border-slate-200 object-contain p-1" />
      ) : (
        <p className="text-sm text-texto-secundario">Todavía no subiste un logo.</p>
      )}

      <label className="flex min-h-[44px] w-fit cursor-pointer items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white">
        {subiendo ? "Subiendo..." : "Subir logo"}
        <input type="file" accept="image/png,image/webp" className="hidden" onChange={manejarArchivo} disabled={subiendo} />
      </label>
      <p className="text-xs text-texto-secundario">PNG o WEBP, hasta 1 MB.</p>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
