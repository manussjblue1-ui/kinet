import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hoyParaguay } from "@/lib/calculo/fechas";
import { clasificarUrgencia, type UrgenciaMantenimiento } from "@/lib/calculo/mantenimiento";
import { FilaMantenimiento } from "./fila-mantenimiento";

const LIMITE = 300;

const TITULO_GRUPO: Record<UrgenciaMantenimiento, string> = {
  vencido: "Vencidos",
  proximo: "Próximos 30 días",
  cercano: "Próximos 90 días",
  lejano: "Más adelante",
};

const ORDEN_GRUPOS: UrgenciaMantenimiento[] = ["vencido", "proximo", "cercano", "lejano"];

export default async function PaginaMantenimientos() {
  const supabase = await createClient();
  const hoy = hoyParaguay();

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
    <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-6">
      <h1 className="text-xl font-bold text-marino">Mantenimientos</h1>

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
    </div>
  );
}
