import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { CatalogoForm } from "../catalogo-form";
import { BotonVolver } from "@/components/boton-volver";

export default async function PaginaEditarCatalogoItem({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/catalogo");

  const supabase = await createClient();
  const { data: item } = await supabase
    .from("catalogo_items")
    .select("tipo, nombre, descripcion, kva, precio_gs, iva_tipo, observaciones_default, plazo_default, activo, cantidad_stock")
    .eq("id", id)
    .single();

  if (!item) notFound();
  const { data: material } = await supabase.from("v_inventario_materiales").select("id").eq("catalogo_item_id", id).maybeSingle();

  return (
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <BotonVolver href="/catalogo" />
      <h1 className="mb-4 text-xl font-bold text-marino">Editar ítem comercial</h1>
      <CatalogoForm
        idParaEditar={id}
        textoBoton="Guardar cambios"
        bloquearStock={!!material}
        valores={{
          tipo: item.tipo,
          nombre: item.nombre,
          descripcion: item.descripcion ?? "",
          kva: item.kva,
          precioGs: item.precio_gs,
          ivaTipo: item.iva_tipo,
          observacionesDefault: item.observaciones_default,
          plazoDefault: item.plazo_default ?? "",
          activo: item.activo,
          cantidadStock: item.cantidad_stock,
        }}
      />
    </div>
  );
}
