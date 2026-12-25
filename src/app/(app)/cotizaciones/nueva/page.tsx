import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { CotizacionForm } from "../cotizacion-form";
import { BotonVolver } from "@/components/boton-volver";

export default async function PaginaNuevaCotizacion() {
  const perfil = await obtenerPerfilActual();
  const supabase = await createClient();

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
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <BotonVolver href="/cotizaciones" />
      <h1 className="mb-4 text-xl font-bold text-marino">Nuevo presupuesto</h1>
      <CotizacionForm
        clientes={clientes ?? []}
        ubicaciones={(ubicaciones ?? []).map((u) => ({
          id: u.id,
          clienteId: u.cliente_id,
          nombre: u.nombre,
          direccion: u.direccion,
        }))}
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
      />
    </div>
  );
}
