import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/server";
import { CotizacionPdf } from "@/lib/pdf/cotizacion-pdf";

const SEGUNDOS_EXPIRACION_ENLACE = 60 * 60 * 24 * 7; // 7 días

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: cotizacion } = await supabase
    .from("cotizaciones")
    .select(
      "id, organizacion_id, codigo, fecha, cliente_id, ubicacion_id, atencion, texto_intro, descuento_pct, descuento_motivo, validez_dias, condicion_pago, entrega, observaciones, subtotal_gs, descuento_gs, total_gs",
    )
    .eq("id", id)
    .single();
  if (!cotizacion) return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });

  const [{ data: items }, { data: cliente }, { data: organizacion }] = await Promise.all([
    supabase
      .from("cotizacion_items")
      .select("descripcion, plazo_entrega, cantidad, unidad, precio_unit_gs, total_linea_gs, oculto_en_pdf")
      .eq("cotizacion_id", id)
      .order("orden"),
    supabase.from("clientes").select("nombre, ruc").eq("id", cotizacion.cliente_id).single(),
    supabase
      .from("organizaciones")
      .select("nombre, ruc, telefono, correo, direccion, eslogan, logo_path, firmante_nombre, firmante_cargo")
      .eq("id", cotizacion.organizacion_id)
      .single(),
  ]);

  if (!cliente || !organizacion) {
    return NextResponse.json({ error: "Faltan datos del cliente o de la organización" }, { status: 404 });
  }

  let ubicacion: { direccion: string | null; ciudad: string | null } | null = null;
  if (cotizacion.ubicacion_id) {
    const { data } = await supabase.from("ubicaciones").select("direccion, ciudad").eq("id", cotizacion.ubicacion_id).single();
    ubicacion = data;
  }

  // Los ítems marcados como "oculto_en_pdf" (ej. el desglose importado de la
  // calculadora) no se listan uno por uno en el PDF del cliente: se juntan en
  // una sola línea para no exponer el detalle interno de costos.
  const itemsVisibles = (items ?? []).filter((i) => !i.oculto_en_pdf);
  const itemsOcultos = (items ?? []).filter((i) => i.oculto_en_pdf);
  const itemsParaPdf = [...itemsVisibles];
  if (itemsOcultos.length > 0) {
    const totalOcultos = itemsOcultos.reduce((acc, i) => acc + i.total_linea_gs, 0);
    itemsParaPdf.push({
      descripcion: "Servicios y materiales",
      plazo_entrega: null,
      cantidad: 1,
      unidad: "u.",
      precio_unit_gs: totalOcultos,
      total_linea_gs: totalOcultos,
      oculto_en_pdf: false,
    });
  }

  let logoUrl: string | null = null;
  if (organizacion.logo_path) {
    const { data: logoFirmado } = await supabase.storage.from("empresa").createSignedUrl(organizacion.logo_path, 3600);
    logoUrl = logoFirmado?.signedUrl ?? null;
  }

  let buffer: Buffer;
  try {
    buffer = await renderToBuffer(
      CotizacionPdf({
        organizacion: {
          nombre: organizacion.nombre,
          ruc: organizacion.ruc,
          telefono: organizacion.telefono,
          correo: organizacion.correo,
          direccion: organizacion.direccion,
          eslogan: organizacion.eslogan,
          logoUrl,
          firmanteNombre: organizacion.firmante_nombre,
          firmanteCargo: organizacion.firmante_cargo,
        },
        cotizacion: {
          codigo: cotizacion.codigo,
          fecha: cotizacion.fecha,
          atencion: cotizacion.atencion,
          textoIntro: cotizacion.texto_intro,
          descuentoPct: cotizacion.descuento_pct,
          descuentoMotivo: cotizacion.descuento_motivo,
          validezDias: cotizacion.validez_dias,
          condicionPago: cotizacion.condicion_pago,
          entrega: cotizacion.entrega,
          observaciones: cotizacion.observaciones,
          subtotalGs: cotizacion.subtotal_gs,
          descuentoGs: cotizacion.descuento_gs,
          totalGs: cotizacion.total_gs,
        },
        cliente: { nombre: cliente.nombre, ruc: cliente.ruc },
        ubicacion,
        items: itemsParaPdf.map((item) => ({
          descripcion: item.descripcion,
          plazoEntrega: item.plazo_entrega,
          cantidad: item.cantidad,
          unidad: item.unidad,
          precioUnitGs: item.precio_unit_gs,
          totalLineaGs: item.total_linea_gs,
        })),
      }),
    );
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : "Error desconocido";
    return NextResponse.json({ error: `No se pudo generar el PDF: ${mensaje}` }, { status: 500 });
  }

  const ruta = `${cotizacion.organizacion_id}/${cotizacion.id}.pdf`;
  const { error: errorSubida } = await supabase.storage
    .from("cotizaciones")
    .upload(ruta, buffer, { contentType: "application/pdf", upsert: true });
  if (errorSubida) return NextResponse.json({ error: "No se pudo guardar el PDF" }, { status: 500 });

  await supabase.from("cotizaciones").update({ pdf_path: ruta }).eq("id", id);

  const { data: firmado, error: errorFirmado } = await supabase.storage
    .from("cotizaciones")
    .createSignedUrl(ruta, SEGUNDOS_EXPIRACION_ENLACE);
  if (errorFirmado || !firmado) return NextResponse.json({ error: "No se pudo generar el enlace" }, { status: 500 });

  return NextResponse.json({ url: firmado.signedUrl });
}
