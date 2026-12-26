import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { BotonVolver } from "@/components/boton-volver";
import { formatearGs } from "@/lib/calculo/formato";
import { InventarioAcciones } from "../../inventario-acciones";
import { InventarioCorrecciones } from "../../inventario-correcciones";

const ETIQUETAS: Record<string, string> = {
  entrada_inicial: "Entrada inicial", reposicion: "Reposición", consumo: "Consumo",
  ajuste: "Ajuste", reversion: "Reversión", regularizacion_costo: "Regularización de costo",
};

export default async function DetalleInventario({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [supabase, perfil] = await Promise.all([createClient(), obtenerPerfilActual()]);
  const esAdmin = perfil?.rol === "admin";
  const [{ data: material }, { data: movimientos }, { data: cotizaciones }, egresosResultado] = await Promise.all([
    supabase.from("v_inventario_materiales").select("*").eq("id", id).single(),
    supabase.from("v_movimientos_inventario").select("*").eq("material_id", id).order("fecha_efectiva", { ascending: false }).order("creado_en", { ascending: false }).limit(100),
    supabase.from("cotizaciones").select("id, codigo, cliente_id").order("fecha", { ascending: false }).limit(100),
    esAdmin
      ? supabase.from("egresos").select("id, descripcion, monto_gs, fecha").eq("tipo", "material").order("fecha", { ascending: false }).limit(100)
      : Promise.resolve({ data: [] as { id: string; descripcion: string | null; monto_gs: number; fecha: string }[] }),
  ]);
  if (!material) notFound();
  const idsClienteCotizacion = [...new Set((cotizaciones ?? []).map((cotizacion) => cotizacion.cliente_id))];
  const { data: clientesCotizacion } =
    idsClienteCotizacion.length > 0
      ? await supabase.from("clientes").select("id, nombre").in("id", idsClienteCotizacion)
      : { data: [] as { id: string; nombre: string }[] };
  const nombreClienteCotizacion = new Map((clientesCotizacion ?? []).map((cliente) => [cliente.id, cliente.nombre]));
  const cotizacionesOpciones = (cotizaciones ?? []).map((cotizacion) => ({
    id: cotizacion.id,
    codigo: cotizacion.codigo,
    cliente: nombreClienteCotizacion.get(cotizacion.cliente_id) ?? "Cliente",
  }));
  const movimientosRevertidos = new Set((movimientos ?? []).map((movimiento) => movimiento.movimiento_original_id).filter(Boolean));

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <div><BotonVolver href="/catalogo" /><div className="flex flex-wrap items-start justify-between gap-2"><div><h1 className="text-xl font-bold text-marino">{material.nombre}</h1><p className="mt-1 text-sm text-texto-secundario">{material.categoria ?? "Sin categoría"} · {material.unidad_medida}</p></div>{!material.activo && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">Archivado</span>}</div></div>
      <section className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-4"><Dato etiqueta="Disponible" valor={`${material.cantidad_disponible}`} detalle={material.unidad_medida} /><Dato etiqueta="Costo promedio" valor={esAdmin ? material.costo_promedio_gs === null ? "Desconocido" : formatearGs(material.costo_promedio_gs) : "—"} /><Dato etiqueta="Valor conocido" valor={esAdmin ? formatearGs(material.valor_conocido_gs ?? 0) : "—"} /><Dato etiqueta="Estado" valor={esAdmin && material.valoracion_incompleta ? "Parcial" : "Al día"} /></section>
      {esAdmin && material.valoracion_incompleta && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Hay saldo histórico sin costo. Registrá una regularización antes de tomar este valor como costo completo.</p>}
      <InventarioAcciones material={{ id: material.id, nombre: material.nombre, cantidad: material.cantidad_disponible, permiteDecimales: material.permite_decimales, costoPromedio: material.costo_promedio_gs }} esAdmin={esAdmin} cotizaciones={cotizacionesOpciones} egresos={egresosResultado.data ?? []} />
      {esAdmin && <InventarioCorrecciones materialId={material.id} activo={material.activo} valoracionIncompleta={material.valoracion_incompleta} movimientos={(movimientos ?? []).map((movimiento) => ({ id: movimiento.id, tipo: movimiento.tipo, cantidad: movimiento.cantidad, fecha: movimiento.fecha_efectiva, esFinanciero: movimiento.tiene_egreso_vinculado, tieneReversion: movimientosRevertidos.has(movimiento.id) }))} />}
      <section className="rounded-2xl bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-marino">Historial de movimientos</h2><span className="text-xs text-texto-secundario">Últimos 100</span></div>{!movimientos?.length ? <p className="py-6 text-center text-sm text-texto-secundario">Todavía no hay movimientos.</p> : <ul className="divide-y divide-slate-100">{movimientos.map((movimiento) => <li key={movimiento.id} className="py-3"><div className="flex justify-between gap-3"><div><p className="text-sm font-medium text-marino">{ETIQUETAS[movimiento.tipo] ?? movimiento.tipo} · {movimiento.cantidad} {material.unidad_medida}</p><p className="mt-0.5 text-xs text-texto-secundario">{movimiento.fecha_efectiva}{movimiento.observaciones ? ` · ${movimiento.observaciones}` : ""}</p></div><div className="shrink-0 text-right text-xs text-texto-secundario">{esAdmin && <p>{movimiento.costo_total_gs === null ? movimiento.costo_desconocido ? "Costo desconocido" : "—" : formatearGs(movimiento.costo_total_gs)}</p>}<p>Saldo: {movimiento.existencias_posteriores ?? "—"}</p></div></div></li>)}</ul>}</section>
    </div>
  );
}

function Dato({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return <div><p className="text-xs text-texto-secundario">{etiqueta}</p><p className="mt-1 truncate text-sm font-bold text-marino">{valor}</p>{detalle && <p className="text-xs text-texto-secundario">{detalle}</p>}</div>;
}
