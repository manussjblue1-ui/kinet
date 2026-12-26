import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";
import { formatearGs } from "@/lib/calculo/formato";

type Filtro = "todos" | "con_stock" | "sin_stock";
const FILTROS: { id: Filtro; etiqueta: string }[] = [{ id: "todos", etiqueta: "Todos" }, { id: "con_stock", etiqueta: "Con stock" }, { id: "sin_stock", etiqueta: "Sin stock" }];

export default async function PaginaInventario({ searchParams }: { searchParams: Promise<{ q?: string; filtro?: string }> }) {
  const { q = "", filtro: filtroParam } = await searchParams;
  const filtro = FILTROS.some((opcion) => opcion.id === filtroParam) ? (filtroParam as Filtro) : "todos";
  const [supabase, perfil] = await Promise.all([createClient(), obtenerPerfilActual()]);
  let consulta = supabase.from("v_inventario_materiales").select("id, nombre, categoria, unidad_medida, cantidad_disponible, costo_promedio_gs, valor_conocido_gs, valoracion_incompleta, activo").eq("activo", true).order("nombre");
  if (q) consulta = consulta.ilike("nombre", `%${q}%`);
  if (filtro === "con_stock") consulta = consulta.gt("cantidad_disponible", 0);
  if (filtro === "sin_stock") consulta = consulta.eq("cantidad_disponible", 0);
  const { data: materiales } = await consulta.limit(500);
  const esAdmin = perfil?.rol === "admin";
  const totalConocido = (materiales ?? []).reduce((total, material) => total + (material.valor_conocido_gs ?? 0), 0);
  const valoracionParcial = esAdmin && (materiales ?? []).some((material) => material.valoracion_incompleta);

  return <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
    <BannerTitulo icono={<Icono><path d="M4 4h16v16H4z M8 8h8 M8 12h5 M8 16h3" /></Icono>}>Inventario</BannerTitulo>
    <div className="grid grid-cols-2 gap-3"><Resumen etiqueta="Materiales" valor={String(materiales?.length ?? 0)} /><Resumen etiqueta={valoracionParcial ? "Valor conocido (parcial)" : "Valor de existencias"} valor={esAdmin ? formatearGs(totalConocido) : "—"} /></div>
    <div className="flex flex-wrap gap-2">
      {esAdmin && <Link href="/catalogo/inventario/nuevo" className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-amarillo px-4 text-sm font-semibold text-marino sm:flex-none">+ Nuevo material</Link>}
      <Link href="/catalogo/comercial" className="flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-marino">Catálogo comercial</Link>
    </div>
    {valoracionParcial && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">La valoración es parcial: hay existencias históricas sin costo regularizado.</p>}
    <form className="space-y-3"><input type="search" name="q" defaultValue={q} placeholder="Buscar material…" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base" />
      <div className="flex gap-2 overflow-x-auto pb-1">{FILTROS.map((opcion) => <Link key={opcion.id} href={`/catalogo?${new URLSearchParams({ ...(q ? { q } : {}), filtro: opcion.id }).toString()}`} className={`flex min-h-[40px] shrink-0 items-center rounded-full px-4 text-sm font-medium ${filtro === opcion.id ? "bg-marino text-white" : "bg-white text-texto-secundario"}`}>{opcion.etiqueta}</Link>)}</div>
    </form>
    {!materiales?.length ? <EstadoVacio esAdmin={esAdmin} /> : <ul className="space-y-3">{materiales.map((material) => <li key={material.id} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"><div className="flex gap-3"><Link href={`/catalogo/inventario/${material.id}`} className="min-w-0 flex-1"><p className="truncate font-semibold text-marino">{material.nombre}</p><p className="mt-1 text-xs text-texto-secundario">{material.categoria ?? "Sin categoría"} · {material.unidad_medida}</p></Link><div className="text-right"><p className="text-lg font-bold text-marino">{material.cantidad_disponible}</p><p className="text-xs text-texto-secundario">{material.unidad_medida}</p></div></div>{esAdmin && <p className="mt-3 text-xs text-texto-secundario">Promedio: {material.costo_promedio_gs === null ? "Desconocido" : formatearGs(material.costo_promedio_gs)}</p>}<div className="mt-3 flex flex-wrap gap-2"><Link href={`/catalogo/inventario/${material.id}`} className="flex min-h-[40px] items-center rounded-lg bg-slate-50 px-3 text-xs font-semibold text-marino">{esAdmin ? "Reponer" : "Ver material"}</Link><Link href={`/catalogo/inventario/${material.id}`} className={`flex min-h-[40px] items-center rounded-lg px-3 text-xs font-semibold ${material.cantidad_disponible > 0 ? "bg-marino text-white" : "bg-slate-100 text-slate-400 pointer-events-none"}`}>Registrar uso</Link></div></li>)}</ul>}
  </div>;
}

function Resumen({ etiqueta, valor }: { etiqueta: string; valor: string }) { return <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-xs text-texto-secundario">{etiqueta}</p><p className="mt-1 text-lg font-bold text-marino">{valor}</p></div>; }
function EstadoVacio({ esAdmin }: { esAdmin: boolean }) { return <div className="rounded-2xl bg-white px-6 py-14 text-center shadow-sm"><p className="font-semibold text-marino">No hay materiales todavía</p><p className="mt-1 text-sm text-texto-secundario">Creá materiales físicos para registrar compras y consumos reales.</p>{esAdmin && <Link href="/catalogo/inventario/nuevo" className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-amarillo px-4 text-sm font-semibold text-marino">Crear material</Link>}</div>; }
