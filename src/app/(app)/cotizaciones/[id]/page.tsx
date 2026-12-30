import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { formatearGs } from "@/lib/calculo/formato";
import { CotizacionForm } from "../cotizacion-form";
import { EstadoControls } from "./estado-controls";
import { BotonPdf } from "./boton-pdf";
import { BotonVolver } from "@/components/boton-volver";

const ETIQUETA_ESTADO = {
  borrador: "Borrador",
  enviada: "Enviada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
} as const;

export default async function PaginaDetalleCotizacion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const perfil = await obtenerPerfilActual();

  const { data: cotizacion } = await supabase
    .from("cotizaciones")
    .select(
      "id, codigo, fecha, estado, cliente_id, ubicacion_id, atencion, texto_intro, descuento_pct, descuento_motivo, validez_dias, condicion_pago, entrega, observaciones, subtotal_gs, descuento_gs, iva_gs, total_gs, creado_por, creado_en, actualizado_por, actualizado_en",
    )
    .eq("id", id)
    .single();

  if (!cotizacion) notFound();

  const idsPerfilCotizacion = [cotizacion.creado_por, cotizacion.actualizado_por].filter((v): v is string => !!v);
  const { data: perfilesCotizacion } =
    idsPerfilCotizacion.length > 0 ? await supabase.from("perfiles").select("id, nombre").in("id", idsPerfilCotizacion) : { data: [] };
  const nombrePerfilCotizacion = new Map((perfilesCotizacion ?? []).map((p) => [p.id, p.nombre]));

  const atribucion = cotizacion.actualizado_por && nombrePerfilCotizacion.has(cotizacion.actualizado_por)
    ? `Modificado por ${nombrePerfilCotizacion.get(cotizacion.actualizado_por)} · ${new Date(cotizacion.actualizado_en).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
    : cotizacion.creado_por && nombrePerfilCotizacion.has(cotizacion.creado_por)
      ? `Creado por ${nombrePerfilCotizacion.get(cotizacion.creado_por)} · ${new Date(cotizacion.creado_en).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
      : null;

  const { data: itemsDb } = await supabase
    .from("cotizacion_items")
    .select("id, catalogo_item_id, orden, descripcion, plazo_entrega, cantidad, unidad, precio_unit_gs, iva_tipo, oculto_en_pdf")
    .eq("cotizacion_id", id)
    .order("orden");

  const { data: cliente } = await supabase.from("clientes").select("nombre").eq("id", cotizacion.cliente_id).single();
  const { data: consumosInventario } = await supabase
    .from("v_movimientos_inventario")
    .select("material_id, cantidad, fecha_efectiva, costo_total_gs, costo_desconocido")
    .eq("cotizacion_id", id)
    .eq("tipo", "consumo")
    .order("fecha_efectiva", { ascending: false });
  const idsMateriales = [...new Set((consumosInventario ?? []).map((movimiento) => movimiento.material_id))];
  const { data: materialesInventario } = idsMateriales.length
    ? await supabase.from("v_inventario_materiales").select("id, nombre, unidad_medida").in("id", idsMateriales)
    : { data: [] as { id: string; nombre: string; unidad_medida: string }[] };
  const nombresMateriales = new Map((materialesInventario ?? []).map((material) => [material.id, material]));

  if (cotizacion.estado === "borrador") {
    const [{ data: clientes }, { data: ubicaciones }, { data: catalogo }, { data: config }] = await Promise.all([
      supabase.from("clientes").select("id, nombre").eq("activo", true).order("nombre").limit(500),
      supabase.from("ubicaciones").select("id, cliente_id, nombre, direccion").limit(2000),
      supabase
        .from("catalogo_items")
        .select("id, tipo, nombre, descripcion, precio_gs, iva_tipo, observaciones_default, plazo_default")
        .eq("activo", true)
        .order("nombre")
        .limit(500),
      perfil
        ? supabase
            .from("configuracion")
            .select("precios_incluyen_iva, redondeo_gs, validez_dias_defecto, condicion_pago_defecto, entrega_defecto, texto_intro_defecto")
            .eq("organizacion_id", perfil.organizacionId)
            .single()
        : Promise.resolve({ data: null }),
    ]);

    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
        <Encabezado codigo={cotizacion.codigo} estado={cotizacion.estado} atribucion={atribucion} />
        <CotizacionForm
          clientes={clientes ?? []}
          ubicaciones={(ubicaciones ?? []).map((u) => ({ id: u.id, clienteId: u.cliente_id, nombre: u.nombre, direccion: u.direccion }))}
          catalogo={(catalogo ?? []).map((c) => ({
            id: c.id,
            tipo: c.tipo,
            nombre: c.nombre,
            descripcion: c.descripcion,
            precioGs: c.precio_gs,
            ivaTipo: c.iva_tipo,
            observacionesDefault: c.observaciones_default,
            plazoDefault: c.plazo_default,
          }))}
          config={{
            preciosIncluyenIva: config?.precios_incluyen_iva ?? true,
            redondeoGs: (config?.redondeo_gs as 1 | 10 | 100 | 1000) ?? 1,
            validezDiasDefecto: config?.validez_dias_defecto ?? 10,
            condicionPagoDefecto: config?.condicion_pago_defecto ?? "Contado",
            entregaDefecto: config?.entrega_defecto ?? "A coordinar",
            textoIntroDefecto: config?.texto_intro_defecto ?? "",
          }}
          existente={{
            id: cotizacion.id,
            clienteId: cotizacion.cliente_id,
            ubicacionId: cotizacion.ubicacion_id ?? "",
            atencion: cotizacion.atencion ?? "",
            textoIntro: cotizacion.texto_intro ?? "",
            descuentoPct: cotizacion.descuento_pct,
            descuentoMotivo: cotizacion.descuento_motivo ?? "",
            validezDias: cotizacion.validez_dias,
            condicionPago: cotizacion.condicion_pago,
            entrega: cotizacion.entrega,
            observaciones: (cotizacion.observaciones ?? []).join("\n"),
            items: (itemsDb ?? []).map((i) => ({
              clave: i.id,
              catalogoItemId: i.catalogo_item_id ?? "",
              descripcion: i.descripcion,
              plazoEntrega: i.plazo_entrega ?? "",
              cantidad: i.cantidad,
              unidad: i.unidad,
              precioUnitGs: i.precio_unit_gs,
              ivaTipo: i.iva_tipo,
              ocultoEnPdf: i.oculto_en_pdf,
            })),
          }}
        />

        <UsoInventario consumos={consumosInventario ?? []} nombresMateriales={nombresMateriales} esAdmin={perfil?.rol === "admin"} />

        <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-marino">Estado</p>
          <EstadoControls id={id} estado={cotizacion.estado} />
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-6">
      <Encabezado codigo={cotizacion.codigo} estado={cotizacion.estado} />

      <section className="space-y-1 rounded-xl bg-white p-4 shadow-sm">
        <p className="text-sm text-texto-secundario">Cliente</p>
        <p className="font-medium text-marino">{cliente?.nombre ?? "—"}</p>
        {cotizacion.atencion && <p className="text-sm text-texto-secundario">Atención: {cotizacion.atencion}</p>}
      </section>

      <section className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-marino">Ítems</p>
        <ul className="divide-y divide-slate-100">
          {(itemsDb ?? [])
            .filter((item) => !item.oculto_en_pdf)
            .map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-marino">{item.descripcion}</p>
                  <p className="text-xs text-texto-secundario">
                    {item.cantidad} {item.unidad} × {formatearGs(item.precio_unit_gs)}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-marino">{formatearGs(item.cantidad * item.precio_unit_gs)}</span>
              </li>
            ))}
        </ul>
      </section>

      {(itemsDb ?? []).some((item) => item.oculto_en_pdf) && (
        <section className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
          <p className="text-sm font-medium text-marino">Ítems de la calculadora (uso interno, no van al PDF)</p>
          <ul className="divide-y divide-slate-100">
            {(itemsDb ?? [])
              .filter((item) => item.oculto_en_pdf)
              .map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <p className="min-w-0 truncate text-marino">{item.descripcion}</p>
                  <span className="shrink-0 font-medium text-marino">{formatearGs(item.cantidad * item.precio_unit_gs)}</span>
                </li>
              ))}
          </ul>
        </section>
      )}

      <UsoInventario consumos={consumosInventario ?? []} nombresMateriales={nombresMateriales} esAdmin={perfil?.rol === "admin"} />

      <section className="space-y-1 rounded-xl bg-marino p-4 text-white">
        <div className="flex items-center justify-between text-sm text-white/90">
          <span>Subtotal</span>
          <span>{formatearGs(cotizacion.subtotal_gs)}</span>
        </div>
        {cotizacion.descuento_gs > 0 && (
          <div className="flex items-center justify-between text-sm text-white/90">
            <span>Descuento</span>
            <span>-{formatearGs(cotizacion.descuento_gs)}</span>
          </div>
        )}
        <div className="mt-2 flex items-center justify-between border-t border-white/20 pt-2 text-lg font-bold">
          <span>Total</span>
          <span>{formatearGs(cotizacion.total_gs)}</span>
        </div>
      </section>

      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-marino">Estado</p>
        <EstadoControls id={id} estado={cotizacion.estado} />
      </section>

      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <p className="text-sm font-medium text-marino">PDF</p>
        <BotonPdf id={id} codigo={cotizacion.codigo} />
      </section>
    </div>
  );
}

function UsoInventario({
  consumos, nombresMateriales, esAdmin,
}: {
  consumos: { material_id: string; cantidad: number; fecha_efectiva: string; costo_total_gs: number | null; costo_desconocido: boolean }[];
  nombresMateriales: Map<string, { id: string; nombre: string; unidad_medida: string }>;
  esAdmin: boolean;
}) {
  if (!consumos.length) return null;
  return <section className="space-y-2 rounded-xl bg-white p-4 shadow-sm"><p className="text-sm font-medium text-marino">Materiales utilizados (interno)</p><ul className="divide-y divide-slate-100">{consumos.map((consumo, indice) => { const material = nombresMateriales.get(consumo.material_id); return <li key={`${consumo.material_id}-${consumo.fecha_efectiva}-${indice}`} className="flex items-center justify-between gap-3 py-2 text-sm"><div><p className="text-marino">{material?.nombre ?? "Material archivado"}</p><p className="text-xs text-texto-secundario">{consumo.cantidad} {material?.unidad_medida ?? "unidades"} · {consumo.fecha_efectiva}</p></div>{esAdmin && <span className="shrink-0 text-xs font-medium text-marino">{consumo.costo_total_gs === null ? consumo.costo_desconocido ? "Costo desconocido" : "—" : formatearGs(consumo.costo_total_gs)}</span>}</li>; })}</ul></section>;
}

function Encabezado({
  codigo,
  estado,
  atribucion,
}: {
  codigo: string;
  estado: keyof typeof ETIQUETA_ESTADO;
  atribucion?: string | null;
}) {
  return (
    <div className="mb-4">
      <BotonVolver href="/cotizaciones" />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-marino">{codigo}</h1>
        <span className="w-fit rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
          {ETIQUETA_ESTADO[estado]}
        </span>
      </div>
      {atribucion && <p className="mt-1 text-[11px] text-texto-secundario">{atribucion}</p>}
    </div>
  );
}
