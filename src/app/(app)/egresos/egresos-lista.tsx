"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatearGs } from "@/lib/calculo/formato";
import { FormEgreso, type CategoriaEgresoOpcion } from "@/components/finanzas/form-egreso";

export interface EgresoFila {
  id: string;
  tipo: "material" | "operativo";
  categoria_id: string | null;
  descripcion: string | null;
  monto_gs: number;
  fecha: string;
  proveedor: string | null;
}

export function EgresosLista({
  egresos,
  categorias,
  totalGs,
}: {
  egresos: EgresoFila[];
  categorias: CategoriaEgresoOpcion[];
  totalGs: number;
}) {
  const mapaCategoria = new Map(categorias.map((c) => [c.id, c.nombre]));

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-marino p-4 text-white">
        <p className="text-sm text-white/80">Total (esta página)</p>
        <p className="text-xl font-bold">{formatearGs(totalGs)}</p>
      </div>

      {egresos.length === 0 ? (
        <p className="py-8 text-center text-sm text-texto-secundario">No hay gastos generales registrados.</p>
      ) : (
        <ul className="space-y-2">
          {egresos.map((e) => (
            <li key={e.id} className="rounded-xl bg-white px-4 py-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 font-medium text-marino">
                  {e.descripcion || (e.categoria_id ? mapaCategoria.get(e.categoria_id) : "Gasto")}
                </p>
                <span className="shrink-0 font-semibold text-marino">{formatearGs(e.monto_gs)}</span>
              </div>
              <p className="text-xs text-texto-secundario">
                {new Date(e.fecha).toLocaleDateString("es-PY")} · {e.tipo === "material" ? "Material" : "Operativo"}
                {e.categoria_id && mapaCategoria.has(e.categoria_id) ? ` · ${mapaCategoria.get(e.categoria_id)}` : ""}
                {e.proveedor ? ` · ${e.proveedor}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NuevoEgresoGeneral({ categorias }: { categorias: CategoriaEgresoOpcion[] }) {
  const router = useRouter();
  const [mostrar, setMostrar] = useState(false);

  if (!mostrar) {
    return (
      <button
        type="button"
        onClick={() => setMostrar(true)}
        className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-dashed border-marino/40 text-sm font-medium text-marino hover:bg-white"
      >
        + Registrar gasto general
      </button>
    );
  }

  return (
    <FormEgreso
      categorias={categorias}
      onListo={() => {
        setMostrar(false);
        router.refresh();
      }}
    />
  );
}
