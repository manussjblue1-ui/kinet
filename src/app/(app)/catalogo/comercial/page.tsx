import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";

export default async function PaginaCatalogoComercial() {
  const [supabase, perfil] = await Promise.all([createClient(), obtenerPerfilActual()]);
  const { data: items } = await supabase
    .from("catalogo_items")
    .select("id, nombre, tipo, activo")
    .order("nombre")
    .limit(500);

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <BannerTitulo icono={<Icono><path d="M4 5h16 M4 10h16 M4 15h10 M4 20h7" /></Icono>}>Catálogo comercial</BannerTitulo>
      <p className="text-sm text-texto-secundario">Precios, IVA y servicios para presupuestos. Las existencias físicas se gestionan desde Inventario.</p>
      {perfil?.rol === "admin" && <Link href="/catalogo/nuevo" className="flex min-h-[44px] items-center justify-center rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino">Nuevo ítem comercial</Link>}
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-white shadow-sm">
        {(items ?? []).map((item) => <li key={item.id}><Link href={`/catalogo/${item.id}`} className="flex min-h-[52px] items-center justify-between px-4 text-sm text-marino hover:bg-slate-50"><span>{item.nombre}</span><span className="text-xs text-texto-secundario">{item.tipo}{!item.activo ? " · Inactivo" : ""}</span></Link></li>)}
      </ul>
    </div>
  );
}
