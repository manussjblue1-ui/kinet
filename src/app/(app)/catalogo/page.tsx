import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { formatearGs } from "@/lib/calculo/formato";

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
    .select("id, tipo, nombre, kva, precio_gs, iva_tipo, activo", { count: "exact" })
    .order("nombre")
    .range(desde, hasta);

  if (q) consulta = consulta.ilike("nombre", `%${q}%`);

  const { data: items, count } = await consulta;
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-marino">Catálogo</h1>
        {esAdmin && (
          <Link
            href="/catalogo/nuevo"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino sm:w-auto"
          >
            Nuevo ítem
          </Link>
        )}
      </div>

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
        <p className="py-12 text-center text-sm text-texto-secundario">No hay ítems en el catálogo.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={esAdmin ? `/catalogo/${item.id}` : "#"}
                className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm ${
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
                    {!item.activo ? " · Inactivo" : ""}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-marino">{formatearGs(item.precio_gs)}</span>
              </Link>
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
