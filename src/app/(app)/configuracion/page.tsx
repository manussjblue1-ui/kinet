import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { OrganizacionForm } from "./organizacion-form";
import { ConfiguracionForm } from "./configuracion-form";
import { CapacidadesForm } from "./capacidades-form";
import { LogoForm } from "./logo-form";

export default async function PaginaConfiguracion() {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/cotizaciones");

  const supabase = await createClient();
  const [{ data: organizacion }, { data: configuracion }] = await Promise.all([
    supabase
      .from("organizaciones")
      .select("id, nombre, ruc, telefono, correo, direccion, eslogan, logo_path, firmante_nombre, firmante_cargo")
      .eq("id", perfil.organizacionId)
      .single(),
    supabase
      .from("configuracion")
      .select(
        "prefijo_cotizacion, siguiente_numero, iva_defecto, precios_incluyen_iva, redondeo_gs, validez_dias_defecto, condicion_pago_defecto, entrega_defecto, texto_intro_defecto, descuento_primer_servicio_pct, capacidades_kva",
      )
      .eq("organizacion_id", perfil.organizacionId)
      .single(),
  ]);

  if (!organizacion || !configuracion) redirect("/cotizaciones");

  let logoUrl: string | null = null;
  if (organizacion.logo_path) {
    const { data } = await supabase.storage.from("empresa").createSignedUrl(organizacion.logo_path, 3600);
    logoUrl = data?.signedUrl ?? null;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
      <h1 className="text-xl font-bold text-marino">Configuración</h1>

      <LogoForm organizacionId={organizacion.id} logoUrl={logoUrl} />

      <OrganizacionForm
        organizacionId={organizacion.id}
        valores={{
          nombre: organizacion.nombre,
          ruc: organizacion.ruc ?? "",
          telefono: organizacion.telefono ?? "",
          correo: organizacion.correo ?? "",
          direccion: organizacion.direccion ?? "",
          eslogan: organizacion.eslogan ?? "",
          firmanteNombre: organizacion.firmante_nombre ?? "",
          firmanteCargo: organizacion.firmante_cargo ?? "",
        }}
      />

      <ConfiguracionForm
        organizacionId={organizacion.id}
        valores={{
          prefijoCotizacion: configuracion.prefijo_cotizacion,
          siguienteNumero: configuracion.siguiente_numero,
          ivaDefecto: configuracion.iva_defecto,
          preciosIncluyenIva: configuracion.precios_incluyen_iva,
          redondeoGs: configuracion.redondeo_gs as 1 | 10 | 100 | 1000,
          validezDiasDefecto: configuracion.validez_dias_defecto,
          condicionPagoDefecto: configuracion.condicion_pago_defecto,
          entregaDefecto: configuracion.entrega_defecto,
          textoIntroDefecto: configuracion.texto_intro_defecto,
          descuentoPrimerServicioPct: configuracion.descuento_primer_servicio_pct,
        }}
      />

      <CapacidadesForm organizacionId={organizacion.id} valores={configuracion.capacidades_kva} />
    </div>
  );
}
