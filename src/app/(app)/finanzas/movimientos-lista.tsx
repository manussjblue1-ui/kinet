"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { formatearGs } from "@/lib/calculo/formato";
import { FormCobro } from "@/components/finanzas/form-cobro";
import { FormEgreso, type CategoriaEgresoOpcion } from "@/components/finanzas/form-egreso";
import { confirmarEliminar } from "@/lib/ui/confirmar";

export interface MovimientoFila {
  movId: string;
  clase: "cobro" | "egreso";
  id: string;
  fecha: string;
  montoGs: number;
  etiqueta: string;
  detalle: string;
  // Campos crudos para precargar el formulario de edición.
  medio?: string | null;
  nroFactura?: string | null;
  tipoEgreso?: "material" | "operativo";
  categoriaId?: string | null;
  descripcion?: string | null;
  proveedor?: string | null;
}

export function MovimientosLista({
  movimientos,
  categorias,
}: {
  movimientos: MovimientoFila[];
  categorias: CategoriaEgresoOpcion[];
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);

  async function eliminar(m: MovimientoFila) {
    const tipoTexto = m.clase === "cobro" ? "el cobro" : "el gasto";
    const confirmado = await confirmarEliminar(
      `¿Querés eliminar ${tipoTexto} "${m.etiqueta}" (${formatearGs(m.montoGs)})? No se puede deshacer.`,
    );
    if (!confirmado) return;

    setEliminando(m.movId);
    const supabase = createClient();
    const { error } = await supabase.from(m.clase === "cobro" ? "cobros" : "egresos").delete().eq("id", m.id);
    setEliminando(null);

    if (error) {
      toast.error(`No se pudo eliminar ${tipoTexto}`);
      return;
    }
    toast.success(`${m.clase === "cobro" ? "Cobro" : "Gasto"} "${m.etiqueta}" eliminado`);
    router.refresh();
  }

  if (movimientos.length === 0) {
    return <p className="py-8 text-center text-sm text-texto-secundario">No hay movimientos registrados todavía.</p>;
  }

  return (
    <ul className="space-y-2">
      {movimientos.map((m) =>
        editando === m.movId ? (
          <li key={m.movId}>
            {m.clase === "cobro" ? (
              <FormCobro
                cobroId={m.id}
                valores={{ montoGs: m.montoGs, fecha: m.fecha, medio: m.medio ?? "", nroFactura: m.nroFactura ?? "" }}
                onListo={() => {
                  setEditando(null);
                  router.refresh();
                }}
              />
            ) : (
              <FormEgreso
                egresoId={m.id}
                categorias={categorias}
                valores={{
                  tipo: m.tipoEgreso ?? "operativo",
                  categoriaId: m.categoriaId ?? "",
                  descripcion: m.descripcion ?? "",
                  montoGs: m.montoGs,
                  fecha: m.fecha,
                  proveedor: m.proveedor ?? "",
                  nroFactura: m.nroFactura ?? "",
                }}
                onListo={() => {
                  setEditando(null);
                  router.refresh();
                }}
              />
            )}
          </li>
        ) : (
          <li key={m.movId} className="rounded-xl bg-white px-4 py-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium text-marino">{m.etiqueta}</p>
                <p className="truncate text-xs text-texto-secundario">
                  {new Date(m.fecha).toLocaleDateString("es-PY")}
                  {m.detalle ? ` · ${m.detalle}` : ""}
                </p>
              </div>
              <span className={`shrink-0 font-semibold ${m.clase === "cobro" ? "text-green-600" : "text-red-600"}`}>
                {m.clase === "cobro" ? "+" : "-"}
                {formatearGs(m.montoGs)}
              </span>
            </div>
            <div className="mt-2 flex gap-3">
              <button type="button" onClick={() => setEditando(m.movId)} className="text-xs font-medium text-marino hover:underline">
                Editar
              </button>
              <button
                type="button"
                onClick={() => eliminar(m)}
                disabled={eliminando === m.movId}
                className="text-xs font-medium text-red-600 hover:underline disabled:opacity-60"
              >
                Eliminar
              </button>
            </div>
          </li>
        ),
      )}
    </ul>
  );
}
