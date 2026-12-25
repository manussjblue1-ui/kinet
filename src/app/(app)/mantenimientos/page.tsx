import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hoyParaguay } from "@/lib/calculo/fechas";
import { clasificarUrgencia, type UrgenciaMantenimiento } from "@/lib/calculo/mantenimiento";
import { FilaMantenimiento } from "./fila-mantenimiento";
import { NuevoMantenimientoForm } from "./nuevo-mantenimiento-form";

const LIMITE = 300;
const LIMITE_HISTORIAL = 200;

const TITULO_GRUPO: Record<UrgenciaMantenimiento, string> = {
  vencido: "Vencidos",
  proximo: "Próximos 45 días",
  cercano: "Próximos 90 días",
  lejano: "Más adelante",
};

const ORDEN_GRUPOS: UrgenciaMantenimiento[] = ["vencido", "proximo", "cercano", "lejano"];

type Vista = "proximos" | "historial";

export default async function PaginaMantenimientos({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; desde?: string; hasta?: string }>;
}) {
  const { vista: vistaParam, desde, hasta } = await searchParams;
  const vista: Vista = vistaParam === "historial" ? "historial" : "proximos";
  const supabase = await createClient();
  const hoy = hoyParaguay();
  const contenido = vista === "proximos" ? await VistaProximos(supabase, hoy) : await VistaHistorial(supabase, desde, hasta);

  const [{ data: clientes }, { data: ubicaciones }, { data: equipos }] = await Promise.all([
    supabase.from("clientes").select("id, nombre").eq("activo", true).order("nombre").limit(500),
    supabase.from("ubicaciones").select("id, cliente_id, nombre, direccion").limit(2000),
    supabase.from("equipos").select("id, ubicacion_id, marca, modelo").eq("activo", true).limit(2000),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-marino">Mantenimientos</h1>
        <div className="flex items-center gap-2">
          <PestañaVista vista="proximos" actual={vista}>
            Próximos
          </PestañaVista>
          <PestañaVista vista="historial" actual={vista}>
            Historial
          </PestañaVista>
        </div>
      </div>

      <NuevoMantenimientoForm
        clientes={clientes ?? []}
        ubicaciones={(ubicaciones ?? []).map((u) => ({
          id: u.id,
          clienteId: u.cliente_id,
          etiqueta: u.nombre || u.direccion || "Ubicación",
        }))}
        equipos={(equipos ?? []).map((e) => ({
          id: e.id,
          ubicacionId: e.ubicacion_id,
          etiqueta: [e.marca, e.modelo].filter(Boolean).join(" ") || "Equipo",
        }))}
      />

      {contenido}
    </div>
  );
}

function PestañaVista({ vista, actual, children }: { vista: Vista; actual: Vista; children: string }) {
  const activa = vista === actual;
  return (
    <Link
      href={`/mantenimientos?vista=${vista}`}
      className={`flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium ${
        activa ? "bg-marino text-white" : "bg-white text-texto-secundario"
      }`}
    >
      {children}
    </Link>
  );
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function VistaProximos(supabase: Supabase, hoy: string) {
  const { data: equipos } = await supabase
    .from("equipos")
    .select("id, ubicacion_id, marca, modelo, kva, proximo_mantenimiento")
    .eq("activo", true)
    .not("proximo_mantenimiento", "is", null)
    .order("proximo_mantenimiento")
    .limit(LIMITE);

  const idsUbicacion = [...new Set((equipos ?? []).map((e) => e.ubicacion_id))];
  const { data: ubicaciones } =
    idsUbicacion.length > 0
      ? await supabase.from("ubicaciones").select("id, cliente_id, nombre, direccion").in("id", idsUbicacion)
      : { data: [] };

  const idsCliente = [...new Set((ubicaciones ?? []).map((u) => u.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0 ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente) : { data: [] };

  const mapaUbicacion = new Map((ubicaciones ?? []).map((u) => [u.id, u]));
  const mapaCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  const grupos: Record<UrgenciaMantenimiento, typeof equipos> = { vencido: [], proximo: [], cercano: [], lejano: [] };
  for (const equipo of equipos ?? []) {
    if (!equipo.proximo_mantenimiento) continue;
    grupos[clasificarUrgencia(equipo.proximo_mantenimiento, hoy)]?.push(equipo);
  }

  const hayEquipos = (equipos ?? []).length > 0;

  return (
    <>
      {!hayEquipos && (
        <p className="py-8 text-center text-sm text-texto-secundario">
          No hay equipos con fecha de próximo mantenimiento cargada todavía.
        </p>
      )}

      {ORDEN_GRUPOS.map((clave) => {
        const items = grupos[clave] ?? [];
        if (items.length === 0) return null;
        return (
          <section key={clave} className="space-y-2">
            <h2 className="text-sm font-semibold text-marino">
              {TITULO_GRUPO[clave]} <span className="text-texto-secundario">({items.length})</span>
            </h2>
            <ul className="space-y-2">
              {items.map((equipo) => {
                const ubicacion = mapaUbicacion.get(equipo.ubicacion_id);
                const nombreCliente = ubicacion ? mapaCliente.get(ubicacion.cliente_id) : undefined;
                return (
                  <li key={equipo.id} className="rounded-xl bg-white px-4 py-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {ubicacion && nombreCliente && (
                          <Link href={`/clientes/${ubicacion.cliente_id}`} className="truncate text-sm font-medium text-marino hover:underline">
                            {nombreCliente}
                          </Link>
                        )}
                        <p className="truncate text-xs text-texto-secundario">
                          {[equipo.marca, equipo.modelo].filter(Boolean).join(" ") || "Equipo"}
                          {equipo.kva ? ` · ${equipo.kva} kVA` : ""}
                          {ubicacion?.nombre || ubicacion?.direccion ? ` · ${ubicacion.nombre || ubicacion.direccion}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <FilaMantenimiento equipoId={equipo.id} proximoMantenimiento={equipo.proximo_mantenimiento!} hoy={hoy} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

async function VistaHistorial(supabase: Supabase, desde?: string, hasta?: string) {
  let consulta = supabase
    .from("servicios")
    .select("id, fecha, cliente_id, equipo_id, ubicacion_id, descripcion")
    .eq("tipo", "mantenimiento")
    .eq("estado", "completado")
    .order("fecha", { ascending: false })
    .limit(LIMITE_HISTORIAL);

  if (desde) consulta = consulta.gte("fecha", desde);
  if (hasta) consulta = consulta.lte("fecha", hasta);

  const { data: servicios } = await consulta;

  const idsCliente = [...new Set((servicios ?? []).map((s) => s.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0 ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente) : { data: [] };
  const mapaCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  const idsEquipo = [...new Set((servicios ?? []).map((s) => s.equipo_id).filter((id): id is string => !!id))];
  const { data: equipos } =
    idsEquipo.length > 0 ? await supabase.from("equipos").select("id, marca, modelo").in("id", idsEquipo) : { data: [] };
  const mapaEquipo = new Map((equipos ?? []).map((e) => [e.id, [e.marca, e.modelo].filter(Boolean).join(" ") || "Equipo"]));

  return (
    <>
      <form className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Desde
          <input
            type="date"
            name="desde"
            defaultValue={desde ?? ""}
            className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-0.5 text-xs text-texto-secundario">
          Hasta
          <input
            type="date"
            name="hasta"
            defaultValue={hasta ?? ""}
            className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
          />
        </label>
        <input type="hidden" name="vista" value="historial" />
        <button type="submit" className="h-10 rounded-lg bg-marino px-4 text-sm font-semibold text-white">
          Filtrar
        </button>
        {(desde || hasta) && (
          <Link href="/mantenimientos?vista=historial" className="h-10 flex items-center px-2 text-sm font-medium text-texto-secundario">
            Limpiar
          </Link>
        )}
      </form>

      {!servicios || servicios.length === 0 ? (
        <p className="py-8 text-center text-sm text-texto-secundario">No hay mantenimientos realizados en este período.</p>
      ) : (
        <ul className="space-y-2">
          {servicios.map((s) => (
            <li key={s.id}>
              <Link
                href={`/clientes/${s.cliente_id}/servicios`}
                className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-marino">{mapaCliente.get(s.cliente_id) ?? "Cliente"}</p>
                  <p className="truncate text-xs text-texto-secundario">
                    {s.equipo_id && mapaEquipo.has(s.equipo_id) ? `${mapaEquipo.get(s.equipo_id)} · ` : ""}
                    {new Date(s.fecha).toLocaleDateString("es-PY")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
