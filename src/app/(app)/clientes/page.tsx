import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { BotonEliminarCliente } from "./boton-eliminar-cliente";

const POR_PAGINA = 20;

export default async function PaginaClientes({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; q?: string }>;
}) {
  const { pagina: paginaParam, q } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;

  const [supabase, perfil] = await Promise.all([createClient(), obtenerPerfilActual()]);
  const esAdmin = perfil?.rol === "admin";
  let consulta = supabase
    .from("clientes")
    .select("id, nombre, ruc, telefono", { count: "exact" })
    .eq("activo", true)
    .order("nombre")
    .range(desde, hasta);

  if (q) consulta = consulta.ilike("nombre", `%${q}%`);

  const { data: clientes, count } = await consulta;
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-marino">Clientes</h1>
        <Link
          href="/clientes/nuevo"
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino sm:w-auto"
        >
          Nuevo cliente
        </Link>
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

      {!clientes || clientes.length === 0 ? (
        <p className="py-12 text-center text-sm text-texto-secundario">No hay clientes todavía.</p>
      ) : (
        <ul className="space-y-2">
          {clientes.map((cliente) => (
            <li key={cliente.id} className="flex items-center gap-1 rounded-xl bg-white shadow-sm">
              <Link
                href={`/clientes/${cliente.id}`}
                className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-marino">{cliente.nombre}</p>
                  <p className="text-xs text-texto-secundario">
                    {[cliente.ruc, cliente.telefono].filter(Boolean).join(" · ") || "Sin más datos"}
                  </p>
                </div>
              </Link>
              <Link
                href={`/clientes/${cliente.id}`}
                aria-label={`Editar a ${cliente.nombre}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-marino hover:bg-slate-100"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z M14.5 5.5l3 3" />
                </svg>
              </Link>
              {esAdmin && <BotonEliminarCliente id={cliente.id} nombre={cliente.nombre} />}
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
    return <span className="flex min-h-[44px] items-center rounded-lg px-4 text-sm text-slate-300">{children}</span>;
  }
  const params = new URLSearchParams({ pagina: String(pagina) });
  if (q) params.set("q", q);
  return (
    <Link
      href={`/clientes?${params.toString()}`}
      className="flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-marino hover:bg-slate-100"
    >
      {children}
    </Link>
  );
}
