import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { BotonEliminarCliente } from "./boton-eliminar-cliente";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";
import { diferenciaDias } from "@/lib/calculo/mantenimiento";
import { hoyParaguay } from "@/lib/calculo/fechas";
import { MapaClientesInteractivo } from "./mapa-clientes-cliente";
import {
  HEX_ESTADO_UBICACION,
  ETIQUETA_ESTADO_UBICACION,
  type EstadoUbicacionCliente,
  type MarcadorUbicacionCliente,
} from "@/components/mapa/mapa-clientes";

const POR_PAGINA = 20;
const DIAS_PROXIMO = 45;
const DIAS_CERCANO = 90;

// De más a menos urgente — "sin_fecha" es el estado por defecto, solo se
// reemplaza si la ubicación tiene al menos un equipo con fecha cargada.
const PRIORIDAD_ESTADO: EstadoUbicacionCliente[] = ["vencido", "proximo", "cercano", "lejano", "sin_fecha"];
function peorEstado(a: EstadoUbicacionCliente, b: EstadoUbicacionCliente): EstadoUbicacionCliente {
  return PRIORIDAD_ESTADO.indexOf(a) <= PRIORIDAD_ESTADO.indexOf(b) ? a : b;
}

type Vista = "lista" | "mapa";
type Supabase = Awaited<ReturnType<typeof createClient>>;

export default async function PaginaClientes({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; q?: string; vista?: string; mantenimiento?: string; capacidad?: string }>;
}) {
  const { pagina: paginaParam, q, vista: vistaParam, mantenimiento, capacidad } = await searchParams;
  const vista: Vista = vistaParam === "mapa" ? "mapa" : "lista";

  const [supabase, perfil] = await Promise.all([createClient(), obtenerPerfilActual()]);
  const esAdmin = perfil?.rol === "admin";

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-4">
        <BannerTitulo
          icono={
            <Icono>
              <path d="M17 20a4 4 0 0 0-10 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M19 20a3 3 0 0 0-2.3-3.9 M16.3 4.2a4 4 0 0 1 0 7.6" />
            </Icono>
          }
        >
          Clientes
        </BannerTitulo>
      </div>

      <Link
        href="/clientes/nuevo"
        className="mb-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M12 5v14 M5 12h14" />
        </svg>
        Nuevo cliente
      </Link>

      <div className="mb-4 flex gap-2">
        <PestañaVista vista="lista" actual={vista}>
          Lista
        </PestañaVista>
        <PestañaVista vista="mapa" actual={vista}>
          Mapa
        </PestañaVista>
      </div>

      {vista === "mapa" ? (
        await VistaMapaClientes(supabase, mantenimiento ?? "todos", capacidad ?? "todos")
      ) : (
        await VistaLista(supabase, esAdmin, paginaParam, q)
      )}
    </div>
  );
}

function PestañaVista({ vista, actual, children }: { vista: Vista; actual: Vista; children: string }) {
  const activa = vista === actual;
  return (
    <Link
      href={`/clientes?vista=${vista}`}
      className={`flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium ${
        activa ? "bg-marino text-white" : "bg-white text-texto-secundario"
      }`}
    >
      {children}
    </Link>
  );
}

async function VistaLista(supabase: Supabase, esAdmin: boolean, paginaParam?: string, q?: string) {
  const pagina = Math.max(1, Number(paginaParam) || 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;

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
    <>
      <form className="mb-4">
        <input type="hidden" name="vista" value="lista" />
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
            <li key={cliente.id} className="flex items-center gap-1 overflow-hidden rounded-xl border-l-4 border-amarillo bg-white shadow-sm">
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
    </>
  );
}

async function VistaMapaClientes(supabase: Supabase, mantenimientoFiltro: string, capacidadFiltro: string) {
  const { data: ubicaciones } = await supabase
    .from("ubicaciones")
    .select("id, cliente_id, nombre, direccion, lat, lng")
    .not("lat", "is", null)
    .not("lng", "is", null)
    .limit(1000);

  const idsCliente = [...new Set((ubicaciones ?? []).map((u) => u.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0 ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente) : { data: [] };
  const mapaCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  const idsUbicacion = (ubicaciones ?? []).map((u) => u.id);
  const { data: equipos } =
    idsUbicacion.length > 0
      ? await supabase
          .from("equipos")
          .select("id, ubicacion_id, marca, modelo, kva, proximo_mantenimiento")
          .eq("activo", true)
          .in("ubicacion_id", idsUbicacion)
      : { data: [] as { id: string; ubicacion_id: string; marca: string | null; modelo: string | null; kva: number | null; proximo_mantenimiento: string | null }[] };

  const equiposPorUbicacion = new Map<string, NonNullable<typeof equipos>>();
  const capacidadesDisponibles = new Set<number>();
  for (const e of equipos ?? []) {
    const lista = equiposPorUbicacion.get(e.ubicacion_id) ?? [];
    lista.push(e);
    equiposPorUbicacion.set(e.ubicacion_id, lista);
    if (e.kva != null) capacidadesDisponibles.add(e.kva);
  }
  const capacidadesOrdenadas = [...capacidadesDisponibles].sort((a, b) => a - b);

  const hoy = hoyParaguay();
  const marcadoresTodos: MarcadorUbicacionCliente[] = [];
  for (const u of ubicaciones ?? []) {
    if (u.lat == null || u.lng == null) continue;
    const equiposDeAca = equiposPorUbicacion.get(u.id) ?? [];

    let estado: EstadoUbicacionCliente = "sin_fecha";
    for (const e of equiposDeAca) {
      if (!e.proximo_mantenimiento) continue;
      const dias = diferenciaDias(e.proximo_mantenimiento, hoy);
      const estadoEquipo: EstadoUbicacionCliente =
        dias < 0 ? "vencido" : dias <= DIAS_PROXIMO ? "proximo" : dias <= DIAS_CERCANO ? "cercano" : "lejano";
      estado = peorEstado(estado, estadoEquipo);
    }

    const equiposEtiqueta =
      equiposDeAca.length === 0
        ? "Sin equipos cargados"
        : equiposDeAca
            .map((e) => [e.marca, e.modelo].filter(Boolean).join(" ") + (e.kva ? ` (${e.kva} kVA)` : ""))
            .join(", ");

    marcadoresTodos.push({
      id: u.id,
      lat: u.lat,
      lng: u.lng,
      estado,
      clienteId: u.cliente_id,
      clienteNombre: mapaCliente.get(u.cliente_id) ?? "Cliente",
      ubicacionEtiqueta: u.nombre || u.direccion || "Ubicación",
      equiposEtiqueta,
    });
  }

  const marcadoresFiltrados = marcadoresTodos.filter((m) => {
    if (mantenimientoFiltro !== "todos" && m.estado !== mantenimientoFiltro) return false;
    if (capacidadFiltro !== "todos") {
      const numCapacidad = Number(capacidadFiltro);
      const equiposDeAca = equiposPorUbicacion.get(m.id) ?? [];
      if (!equiposDeAca.some((e) => e.kva === numCapacidad)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-3">
      <form className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Mantenimiento
          <select
            name="mantenimiento"
            defaultValue={mantenimientoFiltro}
            className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
          >
            <option value="todos">Todos</option>
            {(Object.keys(ETIQUETA_ESTADO_UBICACION) as EstadoUbicacionCliente[]).map((estado) => (
              <option key={estado} value={estado}>
                {ETIQUETA_ESTADO_UBICACION[estado]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Capacidad
          <select
            name="capacidad"
            defaultValue={capacidadFiltro}
            className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
          >
            <option value="todos">Todas</option>
            {capacidadesOrdenadas.map((k) => (
              <option key={k} value={k}>
                {k} kVA
              </option>
            ))}
          </select>
        </label>
        <input type="hidden" name="vista" value="mapa" />
        <button type="submit" className="h-10 rounded-lg bg-marino px-4 text-sm font-semibold text-white">
          Filtrar
        </button>
        {(mantenimientoFiltro !== "todos" || capacidadFiltro !== "todos") && (
          <Link href="/clientes?vista=mapa" className="flex h-10 items-center px-2 text-sm font-medium text-texto-secundario">
            Limpiar
          </Link>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-3 text-xs text-texto-secundario">
        {(Object.keys(ETIQUETA_ESTADO_UBICACION) as EstadoUbicacionCliente[]).map((estado) => (
          <span key={estado} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: HEX_ESTADO_UBICACION[estado] }} />
            {ETIQUETA_ESTADO_UBICACION[estado]}
          </span>
        ))}
      </div>

      {marcadoresFiltrados.length === 0 ? (
        <p className="py-8 text-center text-sm text-texto-secundario">No hay ubicaciones que coincidan con el filtro.</p>
      ) : (
        <MapaClientesInteractivo marcadores={marcadoresFiltrados} />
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
  const params = new URLSearchParams({ pagina: String(pagina), vista: "lista" });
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
