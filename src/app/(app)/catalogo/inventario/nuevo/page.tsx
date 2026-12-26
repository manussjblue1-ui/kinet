import { redirect } from "next/navigation";
import { obtenerPerfilActual } from "@/lib/auth";
import { BotonVolver } from "@/components/boton-volver";
import { InventarioForm } from "../../inventario-form";

export default async function PaginaNuevoMaterial() {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/catalogo");
  return <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6"><BotonVolver href="/catalogo" /><div><h1 className="text-xl font-bold text-marino">Nuevo material</h1><p className="text-sm text-texto-secundario">El costo se usa únicamente para valoración interna.</p></div><InventarioForm /></div>;
}
