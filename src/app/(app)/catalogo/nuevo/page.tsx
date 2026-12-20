import { redirect } from "next/navigation";
import { obtenerPerfilActual } from "@/lib/auth";
import { CatalogoForm } from "../catalogo-form";

export default async function PaginaNuevoCatalogoItem() {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/catalogo");

  return (
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <h1 className="mb-4 text-xl font-bold text-marino">Nuevo ítem del catálogo</h1>
      <CatalogoForm textoBoton="Crear ítem" />
    </div>
  );
}
