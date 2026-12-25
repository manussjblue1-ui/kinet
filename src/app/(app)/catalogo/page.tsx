import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { formatearGs } from "@/lib/calculo/formato";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";
import { BotonDescontarStock } from "./boton-descontar-stock";

const POR_PAGINA = 20;

const ETIQUETAS_TIPO = {
  servicio: "Servicio",
  mano_obra: "Mano de obra",
  repuesto: "Repuesto",
} as const;

export default async function PaginaCatalogo({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; q?: string }>;
}) {
  const { pagina: paginaParam, q } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;

  const [perfil, supabase] = await Promise.all([obtenerPerfilActual(), createClient()]);
  const esAdmin = perfil?.rol === "admin";

  let consulta = supabase
    .from("catalogo_items")
    .select("id, tipo, nombre, kva, precio_gs, iva_tipo, activo, cantidad_stock", { count: "exact" })
    .order("nombre")
    .range(desde, hasta);

  if (q) consulta = consulta.ilike("nombre", `%${q}%`);

  const { data: items, count } = await consulta;
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));

  const { data: clientes } = await supabase.from("clientes").select("id, nombre").eq("activo", true).order("nombre").limit(500);

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-4">
        <BannerTitulo
          icono={
            <Icono>
              <path d="M4 5h16 M4 10h16 M4 15h10 M4 20h7" />
            </Icono>
          }
        >
          Stock
        </BannerTitulo>
      </div>

      {esAdmin && (
        <Link
          href="/catalogo/nuevo"
          className="mb-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M12 5v14 M5 12h14" />
          </svg>
          Nuevo ítem
        </Link>
      )}

      <form className="mb-4">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Buscar por nombre..."
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-marino focus:ring-2 focus:ring-marino/20"
        />
      </form>

      {!items || items.length === 0 ? (
        <p className="py-12 text-center text-sm text-texto-secundario">No hay ítems en el stock.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-xl border-l-4 border-amarillo bg-white shadow-sm">
              <div className="flex flex-wrap items-center">
                <Link
                  href={esAdmin ? `/catalogo/${item.id}` : "#"}
                  className={`flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 ${
                    esAdmin ? "hover:bg-slate-50" : "cursor-default"
                  } ${!item.activo ? "opacity-50" : ""}`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-marino">
                      {item.nombre}
                      {item.kva ? ` · ${item.kva} kVA` : ""}
                    </p>
                    <p className="text-xs text-texto-secundario">
                      {ETIQUETAS_TIPO[item.tipo]} · IVA {item.iva_tipo === "exento" ? "exento" : `${item.iva_tipo}%`}
                      {" · Stock: "}
                      {item.cantidad_stock}
                      {!item.activo ? " · Inactivo" : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-marino">{formatearGs(item.precio_gs)}</span>
                </Link>
                {esAdmin && (
                  <BotonDescontarStock
                    itemId={item.id}
                    nombre={item.nombre}
                    cantidadDisponible={item.cantidad_stock}
                    clientes={clientes ?? []}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {totalPaginas > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <EnlacePagina pagina={pagina - 1} deshabilitado={pagina <= 1} q={q}>
            Anterior
          </EnlacePagina>
          <span className="text-sm text-texto-secundario">
            {pagina} / {totalPaginas}
          </span>
          <EnlacePagina pagina={pagina + 1} deshabilitado={pagina >= totalPaginas} q={q}>
            Siguiente
          </EnlacePagina>
        </div>
      )}
    </div>
  );
}

function EnlacePagina({
  pagina,
  deshabilitado,
  q,
  children,
}: {
  pagina: number;
  deshabilitado: boolean;
  q?: string;
  children: string;
}) {
  if (deshabilitado) {
    return (
      <span className="flex min-h-[44px] items-center rounded-lg px-4 text-sm text-slate-300">{children}</span>
    );
  }
  const params = new URLSearchParams({ pagina: String(pagina) });
  if (q) params.set("q", q);
  return (
    <Link
      href={`/catalogo?${params.toString()}`}
      className="flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-marino hover:bg-slate-100"
    >
      {children}
    </Link>
  );
}
