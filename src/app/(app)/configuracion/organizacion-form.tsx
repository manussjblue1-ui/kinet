"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { organizacionSchema } from "@/lib/validaciones/empresa";

interface ValoresIniciales {
  nombre: string;
  ruc: string;
  telefono: string;
  correo: string;
  direccion: string;
  eslogan: string;
  firmanteNombre: string;
  firmanteCargo: string;
}

export function OrganizacionForm({ organizacionId, valores }: { organizacionId: string; valores: ValoresIniciales }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setOk(false);

    const formData = new FormData(evento.currentTarget);
    const parseo = organizacionSchema.safeParse({
      nombre: formData.get("nombre"),
      ruc: formData.get("ruc") ?? "",
      telefono: formData.get("telefono") ?? "",
      correo: formData.get("correo") ?? "",
      direccion: formData.get("direccion") ?? "",
      eslogan: formData.get("eslogan") ?? "",
      firmanteNombre: formData.get("firmanteNombre") ?? "",
      firmanteCargo: formData.get("firmanteCargo") ?? "",
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase
      .from("organizaciones")
      .update({
        nombre: parseo.data.nombre,
        ruc: parseo.data.ruc || null,
        telefono: parseo.data.telefono || null,
        correo: parseo.data.correo || null,
        direccion: parseo.data.direccion || null,
        eslogan: parseo.data.eslogan || null,
        firmante_nombre: parseo.data.firmanteNombre || null,
        firmante_cargo: parseo.data.firmanteCargo || null,
      })
      .eq("id", organizacionId);
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar");

    setOk(true);
    router.refresh();
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-marino">Datos de la empresa</h2>

      <Campo etiqueta="Nombre">
        <input
          name="nombre"
          required
          placeholder="Ej.: KINET EAS"
          defaultValue={valores.nombre}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="RUC">
          <input
            name="ruc"
            placeholder="Ej.: 80012345-6"
            defaultValue={valores.ruc}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
        <Campo etiqueta="Teléfono">
          <input
            name="telefono"
            placeholder="Ej.: 0981 123 456"
            defaultValue={valores.telefono}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
      </div>

      <Campo etiqueta="Correo">
        <input
          name="correo"
          type="email"
          placeholder="Ej.: contacto@kinet.com.py"
          defaultValue={valores.correo}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <Campo etiqueta="Dirección">
        <input
          name="direccion"
          placeholder="Ej.: Av. Mariscal López 1234, Asunción"
          defaultValue={valores.direccion}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <Campo etiqueta="Eslogan">
        <input
          name="eslogan"
          placeholder="Ej.: Energía y respaldo continuo"
          defaultValue={valores.eslogan}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre del firmante">
          <input
            name="firmanteNombre"
            defaultValue={valores.firmanteNombre}
            placeholder="Para la firma del PDF"
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
        <Campo etiqueta="Cargo del firmante">
          <input
            name="firmanteCargo"
            placeholder="Ej.: Gerente General"
            defaultValue={valores.firmanteCargo}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {ok && <p className="text-sm text-green-700">Guardado.</p>}

      <button
        type="submit"
        disabled={enviando}
        className="h-11 rounded-lg bg-marino px-6 text-sm font-semibold text-white disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar datos"}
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
