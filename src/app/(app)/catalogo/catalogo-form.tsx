"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { catalogoItemSchema } from "@/lib/validaciones/catalogo";
import { SelectorKva } from "@/components/selector-kva";

interface ValoresIniciales {
  tipo: "servicio" | "mano_obra" | "repuesto";
  nombre: string;
  descripcion: string;
  kva: number | null;
  precioGs: number;
  ivaTipo: "10" | "5" | "exento";
  observacionesDefault: string[];
  plazoDefault: string;
  activo: boolean;
  cantidadStock: number;
}

function leerFormulario(formData: FormData) {
  const observaciones = String(formData.get("observaciones") ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  const kvaRaw = formData.get("kva");

  return catalogoItemSchema.safeParse({
    tipo: formData.get("tipo"),
    nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion") ?? "",
    kva: kvaRaw ? Number(kvaRaw) : undefined,
    precioGs: Number(formData.get("precioGs") ?? 0),
    ivaTipo: formData.get("ivaTipo"),
    observacionesDefault: observaciones,
    plazoDefault: formData.get("plazoDefault") ?? "",
    activo: formData.get("activo") === "on",
    cantidadStock: Number(formData.get("cantidadStock") ?? 0),
  });
}

export function CatalogoForm({
  idParaEditar,
  valores,
  textoBoton,
  bloquearStock = false,
}: {
  idParaEditar?: string;
  valores?: Partial<ValoresIniciales>;
  textoBoton: string;
  bloquearStock?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const parseo = leerFormulario(new FormData(evento.currentTarget));
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const fila = {
      tipo: parseo.data.tipo,
      nombre: parseo.data.nombre,
      descripcion: parseo.data.descripcion || null,
      kva: parseo.data.kva ?? null,
      precio_gs: parseo.data.precioGs,
      iva_tipo: parseo.data.ivaTipo,
      observaciones_default: parseo.data.observacionesDefault,
      plazo_default: parseo.data.plazoDefault || null,
      activo: parseo.data.activo,
      ...(bloquearStock ? {} : { cantidad_stock: parseo.data.cantidadStock }),
    };

    const { error: errorDb } = idParaEditar
      ? await supabase.from("catalogo_items").update(fila).eq("id", idParaEditar)
      : await supabase.from("catalogo_items").insert(fila);

    setEnviando(false);
    if (errorDb) {
      setError("No se pudo guardar el ítem");
      return;
    }

    router.push("/catalogo");
    router.refresh();
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Tipo">
          <select
            name="tipo"
            defaultValue={valores?.tipo ?? "servicio"}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          >
            <option value="servicio">Servicio</option>
            <option value="mano_obra">Mano de obra</option>
            <option value="repuesto">Repuesto</option>
          </select>
        </Campo>

        <Campo etiqueta="kVA (opcional)">
          <SelectorKva valorInicial={valores?.kva ?? null} />
        </Campo>
      </div>

      <Campo etiqueta="Nombre">
        <input
          name="nombre"
          required
          placeholder="Ej.: Servicio de mantenimiento de grupo generador"
          defaultValue={valores?.nombre}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <Campo etiqueta="Descripción">
        <textarea
          name="descripcion"
          rows={2}
          placeholder="Detalle breve de lo que incluye este ítem"
          defaultValue={valores?.descripcion}
          className="w-full rounded-lg border border-slate-200 p-3 text-base"
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Precio (Gs.)">
          <input
            name="precioGs"
            type="number"
            min="0"
            step="1"
            required
            placeholder="Ej.: 3973200"
            defaultValue={valores?.precioGs}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>

        <Campo etiqueta="IVA">
          <select
            name="ivaTipo"
            defaultValue={valores?.ivaTipo ?? "10"}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          >
            <option value="10">10%</option>
            <option value="5">5%</option>
            <option value="exento">Exento</option>
          </select>
        </Campo>
      </div>

      {bloquearStock ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Las existencias de este ítem se administran desde Inventario y no pueden editarse aquí.
        </p>
      ) : (
        <Campo etiqueta="Cantidad en stock (legado)">
          <input
            name="cantidadStock"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            defaultValue={valores?.cantidadStock ?? 0}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
      )}

      <Campo etiqueta="Observaciones por defecto (una por línea)">
        <textarea
          name="observaciones"
          rows={4}
          placeholder={"Ej.:\nFiltros originales\nContempla traslado y mano de obra"}
          defaultValue={valores?.observacionesDefault?.join("\n")}
          className="w-full rounded-lg border border-slate-200 p-3 text-base"
        />
      </Campo>

      <Campo etiqueta="Plazo de entrega por defecto">
        <input
          name="plazoDefault"
          defaultValue={valores?.plazoDefault}
          placeholder="A coordinar"
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-marino">
        <input
          type="checkbox"
          name="activo"
          defaultChecked={valores?.activo ?? true}
          className="h-5 w-5 rounded border-slate-300"
        />
        Activo (visible al armar presupuestos)
      </label>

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
