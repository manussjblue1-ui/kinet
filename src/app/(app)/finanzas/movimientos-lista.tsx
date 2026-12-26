"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { formatearGs } from "@/lib/calculo/formato";
import { FormCobro } from "@/components/finanzas/form-cobro";
import { FormEgreso, type CategoriaEgresoOpcion } from "@/components/finanzas/form-egreso";
import { confirmarEliminar } from "@/lib/ui/confirmar";
import { MenuContextual, ItemMenuContextual } from "@/components/ui/menu-contextual";
import { EstadoVacio } from "@/components/ui/estado-vacio";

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

type Vista = "ambos" | "ingresos" | "egresos";

function IconoCobro() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5">
      <path d="M12 3v12 M7 10l5 5 5-5 M4 21h16" />
    </svg>
  );
}

function IconoEgresoMaterial() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5">
      <path d="M21 8 12 3 3 8v8l9 5 9-5Z M3 8l9 5 9-5 M12 13v8" />
    </svg>
  );
}

function IconoEgresoOperativo() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4.5 w-4.5">
      <path d="M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z" />
    </svg>
  );
}

function IconoMovimiento({ m }: { m: MovimientoFila }) {
  if (m.clase === "cobro") return <IconoCobro />;
  return m.tipoEgreso === "material" ? <IconoEgresoMaterial /> : <IconoEgresoOperativo />;
}

const MENSAJE_SIN_DATOS: Record<Vista, string> = {
  ambos: "Todavía no hay movimientos registrados.",
  ingresos: "Todavía no hay ingresos registrados.",
  egresos: "Todavía no hay egresos registrados.",
};

export function MovimientosLista({
  movimientos,
  categorias,
  vista = "ambos",
  error = false,
}: {
  movimientos: MovimientoFila[];
  categorias: CategoriaEgresoOpcion[];
  vista?: Vista;
  error?: boolean;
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
    const { error: errorDb } = await supabase.from(m.clase === "cobro" ? "cobros" : "egresos").delete().eq("id", m.id);
    setEliminando(null);

    if (errorDb) {
      toast.error(`No se pudo eliminar ${tipoTexto}`);
      return;
    }
    toast.success(`${m.clase === "cobro" ? "Cobro" : "Gasto"} "${m.etiqueta}" eliminado`);
    router.refresh();
  }

  if (error) {
    return (
      <EstadoVacio
        variante="error"
        titulo="No se pudieron cargar los movimientos"
        descripcion="Probá recargar la página en unos segundos."
        icono={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
            <path d="M12 9v4 M12 17h.01 M10.3 3.9 2 18a1 1 0 0 0 .9 1.5h18.2a1 1 0 0 0 .9-1.5L13.7 3.9a1 1 0 0 0-1.7 0Z" />
          </svg>
        }
      />
    );
  }

  if (movimientos.length === 0) {
    return (
      <EstadoVacio
        titulo="Sin movimientos"
        descripcion={MENSAJE_SIN_DATOS[vista]}
        icono={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
            <path d="M4 19h16 M8 19v-6 M13 19v-10 M18 19v-4" />
          </svg>
        }
      />
    );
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
          <li key={m.movId} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                m.clase === "cobro" ? "bg-exito/10 text-exito" : "bg-error/10 text-error"
              }`}
              aria-hidden="true"
            >
              <IconoMovimiento m={m} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-marino" title={m.etiqueta}>
                {m.etiqueta}
              </p>
              <p className="truncate text-xs text-texto-secundario">
                {new Date(m.fecha).toLocaleDateString("es-PY")}
                {m.detalle ? ` · ${m.detalle}` : ""}
              </p>
            </div>

            <span className={`shrink-0 font-semibold tabular-nums ${m.clase === "cobro" ? "text-exito" : "text-error"}`}>
              {m.clase === "cobro" ? "+" : "−"}
              {formatearGs(m.montoGs)}
            </span>

            <MenuContextual etiqueta={`Más acciones para ${m.etiqueta}`}>
              <ItemMenuContextual onClick={() => setEditando(m.movId)}>Editar movimiento</ItemMenuContextual>
              <ItemMenuContextual onClick={() => eliminar(m)} peligroso>
                {eliminando === m.movId ? "Eliminando..." : "Eliminar movimiento"}
              </ItemMenuContextual>
            </MenuContextual>
          </li>
        ),
      )}
    </ul>
  );
}
