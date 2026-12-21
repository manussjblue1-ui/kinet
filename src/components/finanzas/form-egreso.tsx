"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { egresoSchema } from "@/lib/validaciones/finanzas";

export interface CategoriaEgresoOpcion {
  id: string;
  tipo: "material" | "operativo";
  nombre: string;
}

export function FormEgreso({
  servicioId,
  categorias,
  onListo,
}: {
  servicioId?: string;
  categorias: CategoriaEgresoOpcion[];
  onListo: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [tipo, setTipo] = useState<"material" | "operativo">("operativo");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const categoriasDelTipo = useMemo(() => categorias.filter((c) => c.tipo === tipo), [categorias, tipo]);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = egresoSchema.safeParse({
      tipo: formData.get("tipo"),
      categoriaId: (formData.get("categoriaId") as string) || undefined,
      descripcion: formData.get("descripcion") ?? "",
      montoGs: Number(formData.get("montoGs") ?? 0),
      fecha: formData.get("fecha"),
      proveedor: formData.get("proveedor") ?? "",
      nroFactura: formData.get("nroFactura") ?? "",
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    // Igual que con cobros: el operador carga pero no lee (RLS), así que no pedimos .select().
    const { error: errorDb } = await supabase.from("egresos").insert({
      servicio_id: servicioId ?? null,
      tipo: parseo.data.tipo,
      categoria_id: parseo.data.categoriaId ?? null,
      descripcion: parseo.data.descripcion || null,
      monto_gs: parseo.data.montoGs,
      fecha: parseo.data.fecha,
      proveedor: parseo.data.proveedor || null,
      nro_factura: parseo.data.nroFactura || null,
    });
    setEnviando(false);

    if (errorDb) return setError("No se pudo registrar el gasto");

    formRef.current?.reset();
    setOk(true);
    setTimeout(onListo, 800);
  }

  if (ok) return <p className="rounded-lg bg-green-50 p-3 text-xs font-medium text-green-700">Gasto registrado.</p>;

  return (
    <form ref={formRef} onSubmit={manejarEnvio} className="space-y-2 rounded-lg bg-slate-50 p-3">
      <div className="grid grid-cols-2 gap-2">
        <select
          name="tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as "material" | "operativo")}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        >
          <option value="material">Material</option>
          <option value="operativo">Operativo</option>
        </select>
        <select name="categoriaId" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" disabled={categoriasDelTipo.length === 0}>
          <option value="">Sin categoría</option>
          {categoriasDelTipo.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>

      <input name="descripcion" placeholder="Descripción" className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm" />

      <div className="grid grid-cols-2 gap-2">
        <input
          name="montoGs"
          type="number"
          min="1"
          step="1"
          required
          placeholder="Monto (Gs.)"
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
        <input
          name="fecha"
          type="date"
          required
          defaultValue={new Date().toISOString().slice(0, 10)}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input name="proveedor" placeholder="Proveedor" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
        <input name="nroFactura" placeholder="N° de factura" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="h-9 rounded-lg bg-marino px-4 text-xs font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Guardando..." : "Guardar gasto"}
        </button>
        <button type="button" onClick={onListo} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}
