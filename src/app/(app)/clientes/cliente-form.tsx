"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clienteSchema } from "@/lib/validaciones/clientes";

interface ValoresIniciales {
  nombre: string;
  ruc: string;
  telefono: string;
  correo: string;
  notas: string;
}

export function ClienteForm({
  idParaEditar,
  valores,
  textoBoton,
}: {
  idParaEditar?: string;
  valores?: Partial<ValoresIniciales>;
  textoBoton: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = clienteSchema.safeParse({
      nombre: formData.get("nombre"),
      ruc: formData.get("ruc") ?? "",
      telefono: formData.get("telefono") ?? "",
      correo: formData.get("correo") ?? "",
      notas: formData.get("notas") ?? "",
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const fila = {
      nombre: parseo.data.nombre,
      ruc: parseo.data.ruc || null,
      telefono: parseo.data.telefono || null,
      correo: parseo.data.correo || null,
      notas: parseo.data.notas || null,
    };

    if (idParaEditar) {
      const { error: errorDb } = await supabase.from("clientes").update(fila).eq("id", idParaEditar);
      setEnviando(false);
      if (errorDb) return setError("No se pudo actualizar el cliente");
      router.refresh();
      return;
    }

    const { data, error: errorDb } = await supabase.from("clientes").insert(fila).select("id").single();
    setEnviando(false);
    if (errorDb || !data) return setError("No se pudo guardar el cliente");

    router.push(`/clientes/${data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-4">
      <Campo etiqueta="Nombre">
        <input
          name="nombre"
          required
          placeholder="Ej.: Juan Pérez o Avícola San Juan S.A."
          defaultValue={valores?.nombre}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="RUC">
          <input
            name="ruc"
            placeholder="Ej.: 80012345-6"
            defaultValue={valores?.ruc}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
        <Campo etiqueta="Teléfono">
          <input
            name="telefono"
            placeholder="Ej.: 0981 123 456"
            defaultValue={valores?.telefono}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
      </div>

      <Campo etiqueta="Correo">
        <input
          name="correo"
          type="email"
          placeholder="Ej.: cliente@correo.com"
          defaultValue={valores?.correo}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <Campo etiqueta="Notas">
        <textarea
          name="notas"
          rows={3}
          placeholder="Datos útiles sobre este cliente (horarios de atención, contacto alternativo, etc.)"
          defaultValue={valores?.notas}
          className="w-full rounded-lg border border-slate-200 p-3 text-base"
        />
      </Campo>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-11 w-full rounded-lg bg-marino font-semibold text-white disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {enviando ? "Guardando..." : textoBoton}
      </button>
    </form>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-marino">{etiqueta}</label>
      {children}
    </div>
  );
}
