"use client";

import { useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ubicacionSchema } from "@/lib/validaciones/clientes";

const SelectorUbicacionMapa = dynamic(() => import("@/components/mapa/selector-ubicacion"), {
  ssr: false,
  loading: () => <div className="h-[260px] w-full animate-pulse rounded-lg bg-slate-100" />,
});

export interface UbicacionValores {
  nombre: string;
  direccion: string;
  ciudad: string;
  referencia: string;
  lat: number | null;
  lng: number | null;
}

export function UbicacionForm({
  clienteId,
  ubicacionId,
  valores,
  sinTarjeta = false,
  onListo,
  onCancelar,
}: {
  clienteId: string;
  ubicacionId?: string;
  valores?: UbicacionValores;
  /** true cuando ya se renderiza dentro de una tarjeta propia (ver ubicaciones-section.tsx
   * al editar, donde la tarjeta también tiene que mostrar EquiposSection debajo). */
  sinTarjeta?: boolean;
  onListo?: () => void;
  onCancelar?: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [lat, setLat] = useState<number | null>(valores?.lat ?? null);
  const [lng, setLng] = useState<number | null>(valores?.lng ?? null);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = ubicacionSchema.safeParse({
      nombre: formData.get("nombre") ?? "",
      direccion: formData.get("direccion") ?? "",
      ciudad: formData.get("ciudad") ?? "",
      referencia: formData.get("referencia") ?? "",
      lat: lat ?? undefined,
      lng: lng ?? undefined,
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const fila = {
      nombre: parseo.data.nombre || null,
      direccion: parseo.data.direccion || null,
      ciudad: parseo.data.ciudad || null,
      referencia: parseo.data.referencia || null,
      lat: parseo.data.lat ?? null,
      lng: parseo.data.lng ?? null,
    };
    const { error: errorDb } = ubicacionId
      ? await supabase.from("ubicaciones").update(fila).eq("id", ubicacionId)
      : await supabase.from("ubicaciones").insert({ ...fila, cliente_id: clienteId });
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar la ubicación");

    formRef.current?.reset();
    setLat(null);
    setLng(null);
    onListo?.();
    router.refresh();
  }

  return (
    <form ref={formRef} onSubmit={manejarEnvio} className={sinTarjeta ? "space-y-3" : "space-y-3 rounded-xl bg-white p-4 shadow-sm"}>
      <p className="text-sm font-medium text-marino">{ubicacionId ? "Editar ubicación" : "Agregar ubicación"}</p>

      <SelectorUbicacionMapa lat={lat} lng={lng} onCambiar={(nuevoLat, nuevoLng) => {
        setLat(nuevoLat);
        setLng(nuevoLng);
      }} />

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          name="nombre"
          placeholder="Nombre (ej.: Casa central)"
          defaultValue={valores?.nombre ?? ""}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
        <input
          name="ciudad"
          placeholder="Ciudad"
          defaultValue={valores?.ciudad ?? ""}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </div>
      <input
        name="direccion"
        placeholder="Dirección"
        defaultValue={valores?.direccion ?? ""}
        className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
      />
      <input
        name="referencia"
        placeholder="Referencia"
        defaultValue={valores?.referencia ?? ""}
        className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
      />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="h-11 rounded-lg bg-marino px-6 text-sm font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Guardando..." : ubicacionId ? "Guardar cambios" : "Agregar"}
        </button>
        {onCancelar && (
          <button type="button" onClick={onCancelar} className="h-11 rounded-lg px-3 text-sm font-medium text-texto-secundario">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
