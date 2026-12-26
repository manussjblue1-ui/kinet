import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { formatearGs } from "@/lib/calculo/formato";
import { saludoSegunHora } from "@/lib/calculo/fechas";
import { BotonEliminarCotizacion } from "./boton-eliminar-cotizacion";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";

const POR_PAGINA = 20;

const ESTADOS = ["borrador", "enviada", "aceptada", "rechazada"] as const;

const ESTILO_ESTADO: Record<(typeof ESTADOS)[number], string> = {
  borrador: "bg-slate-100 text-slate-600",
  enviada: "bg-blue-100 text-blue-700",
  aceptada: "bg-green-100 text-green-700",
  rechazada: "bg-red-100 text-red-700",
};

const ETIQUETA_ESTADO: Record<(typeof ESTADOS)[number], string> = {
  borrador: "Borrador",
  enviada: "Enviada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
};

const ICONO_ESTADO: Record<(typeof ESTADOS)[number], string> = {
  borrador: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z M14.5 5.5l3 3",
  enviada: "M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  aceptada: "M20 6 9 17l-5-5",
  rechazada: "M18 6 6 18 M6 6l12 12",
};

export default async function PaginaCotizaciones({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; estado?: string; q?: string }>;
}) {
  const { pagina: paginaParam, estado: estadoParam, q } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;
  const estado = ESTADOS.find((e) => e === estadoParam);

  const [perfil, supabase] = await Promise.all([obtenerPerfilActual(), createClient()]);
  const esAdmin = perfil?.rol === "admin";

  let consulta = supabase
    .from("cotizaciones")
    .select("id, codigo, fecha, estado, total_gs, cliente_id", { count: "exact" })
    .order("fecha", { ascending: false })
    .order("numero", { ascending: false })
    .range(desde, hasta);

  if (estado) consulta = consulta.eq("estado", estado);
  if (q) consulta = consulta.ilike("codigo", `%${q}%`);

  const { data: cotizaciones, count } = await consulta;
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));

  const idsCliente = [...new Set((cotizaciones ?? []).map((c) => c.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0
      ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente)
      : { data: [] };
  const nombreCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      {perfil && (
        <p className="mb-2 text-sm font-medium text-texto-secundario">
          {saludoSegunHora()}, {perfil.nombre}!
        </p>
      )}

      <div className="mb-4">
        <BannerTitulo
          icono={
            <Icono>
              <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M13 3v5h5 M9 13h6 M9 17h6" />
            </Icono>
          }
        >
          Presupuestos
        </BannerTitulo>
      </div>

      <Link
        href="/cotizaciones/nueva"
        className="mb-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M12 5v14 M5 12h14" />
        </svg>
        Nuevo presupuesto
      </Link>

      <form className="mb-3">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Buscar por código (ej.: KNT-16)..."
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-marino focus:ring-2 focus:ring-marino/20"
        />
      </form>

      <div className="mb-4 flex gap-2 overflow-x-auto">
        <PestañaEstado estado={undefined} actual={estado} q={q}>
          Todas
        </PestañaEstado>
        {ESTADOS.map((e) => (
          <PestañaEstado key={e} estado={e} actual={estado} q={q}>
            {ETIQUETA_ESTADO[e]}
          </PestañaEstado>
        ))}
      </div>

      {!cotizaciones || cotizaciones.length === 0 ? (
        <p className="py-12 text-center text-sm text-texto-secundario">No hay presupuestos todavía.</p>
      ) : (
        <ul className="space-y-2">
          {cotizaciones.map((cot) => (
            <li key={cot.id} className="flex items-center gap-1 overflow-hidden rounded-xl border-l-4 border-amarillo bg-white shadow-sm">
              <Link
                href={`/cotizaciones/${cot.id}`}
                className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-marino">
                    {cot.codigo} · {nombreCliente.get(cot.cliente_id) ?? "Cliente"}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-texto-secundario">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M3 10h18 M8 3v4 M16 3v4" />
                    </svg>
                    {new Date(cot.fecha).toLocaleDateString("es-PY")}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-semibold text-marino">{formatearGs(cot.total_gs)}</span>
                  <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_ESTADO[cot.estado]}`}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                      <path d={ICONO_ESTADO[cot.estado]} />
                    </svg>
                    {ETIQUETA_ESTADO[cot.estado]}
                  </span>
                </div>
              </Link>
              {esAdmin && <BotonEliminarCotizacion id={cot.id} codigo={cot.codigo} />}
            </li>
          ))}
        </ul>
      )}

      {totalPaginas > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <EnlacePagina pagina={pagina - 1} deshabilitado={pagina <= 1} estado={estado} q={q}>
            Anterior
          </EnlacePagina>
          <span className="text-sm text-texto-secundario">
            {pagina} / {totalPaginas}
          </span>
          <EnlacePagina pagina={pagina + 1} deshabilitado={pagina >= totalPaginas} estado={estado} q={q}>
            Siguiente
          </EnlacePagina>
        </div>
      )}
    </div>
  );
}

function PestañaEstado({
  estado,
  actual,
  q,
  children,
}: {
  estado?: (typeof ESTADOS)[number];
  actual?: (typeof ESTADOS)[number];
  q?: string;
  children: string;
}) {
  const params = new URLSearchParams();
  if (estado) params.set("estado", estado);
  if (q) params.set("q", q);
  const href = `/cotizaciones${params.toString() ? `?${params.toString()}` : ""}`;
  const activa = estado === actual;
  return (
    <Link
      href={href}
      className={`flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-sm font-medium ${
        activa ? "bg-marino text-white" : "bg-white text-texto-secundario"
      }`}
    >
      {children}
    </Link>
  );
}

function EnlacePagina({
  pagina,
  deshabilitado,
  estado,
  q,
  children,
}: {
  pagina: number;
  deshabilitado: boolean;
  estado?: (typeof ESTADOS)[number];
  q?: string;
  children: string;
}) {
  if (deshabilitado) {
    return <span className="flex min-h-[44px] items-center rounded-lg px-4 text-sm text-slate-300">{children}</span>;
  }
  const params = new URLSearchParams({ pagina: String(pagina) });
  if (estado) params.set("estado", estado);
  if (q) params.set("q", q);
  return (
    <Link
      href={`/cotizaciones?${params.toString()}`}
      className="flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-marino hover:bg-slate-100"
    >
      {children}
    </Link>
  );
}
