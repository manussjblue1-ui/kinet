"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/types";
import { tituloUnicoSchema } from "@/lib/validaciones/landing-contenido";
import { revalidarLanding } from "./revalidar-landing";
import { z } from "zod";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

/** Beneficios y "por qué confiar" tienen la misma forma (4 títulos, sin imagen —
 * el ícono de cada uno es fijo, ver src/lib/landing/contenido.ts). */
export function ListaTitulosForm({
  fila,
  columna,
  titulo,
  valores,
  etiquetasCampo,
}: {
  fila: FilaLanding;
  columna: "beneficios" | "atributos_confianza";
  titulo: string;
  valores: { titulo: string }[];
  etiquetasCampo: string[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const schemaLista = z.array(tituloUnicoSchema).length(valores.length);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const datos = new FormData(evento.currentTarget);
    const nuevos = valores.map((_, indice) => ({ titulo: String(datos.get(`titulo-${indice}`) ?? "") }));
    const validado = schemaLista.safeParse(nuevos);
    if (!validado.success) return setError(validado.error.issues[0]?.message ?? "Revisá los campos");

    setGuardando(true);
    const payload =
      columna === "beneficios"
        ? { beneficios: validado.data, actualizado_en: new Date().toISOString() }
        : { atributos_confianza: validado.data, actualizado_en: new Date().toISOString() };
    const { error: errorDb } = await createClient().from("landing_contenido").update(payload).eq("id", fila.id);
    setGuardando(false);

    if (errorDb) {
      setError("No se pudo guardar");
      toast.error(`No se pudo guardar "${titulo}"`);
      return;
    }
    toast.success(`${titulo} actualizado`);
    await revalidarLanding();
    router.refresh();
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold text-marino">{titulo}</h2>
      <form onSubmit={guardar} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {valores.map((valor, indice) => (
            <label key={indice} className="block space-y-1 text-sm font-medium text-marino">
              {etiquetasCampo[indice] ?? `Ítem ${indice + 1}`}
              <input name={`titulo-${indice}`} defaultValue={valor.titulo} maxLength={120} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" />
            </label>
          ))}
        </div>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={guardando} className="flex min-h-[44px] items-center rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">
          {guardando ? "Guardando..." : `Guardar ${titulo.toLowerCase()}`}
        </button>
      </form>
    </section>
  );
}
