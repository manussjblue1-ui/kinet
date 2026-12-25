import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { hoyParaguay, inicioSemana, inicioMes, restarDias, inicioMesesAtras } from "@/lib/calculo/fechas";
import { ResumenTarjetas, type ResumenPeriodo } from "./resumen-tarjetas";
import { GraficoFinanzas, type PuntoFinanzas } from "./grafico-finanzas";
import { MovimientosLista, type MovimientoFila } from "./movimientos-lista";

const RESUMEN_VACIO: ResumenPeriodo = { cobrado: 0, inversion: 0, gastos: 0, ganancia: 0, cantServicios: 0 };
const LIMITE_MOVIMIENTOS = 80;

export default async function PaginaFinanzas() {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/cotizaciones");

  const supabase = await createClient();
  const hoy = hoyParaguay();

  const [resHoy, resSemana, resMes, serieDias, serieSemanas, serieMeses] = await Promise.all([
    supabase.rpc("resumen_finanzas", { p_desde: hoy, p_hasta: hoy }),
    supabase.rpc("resumen_finanzas", { p_desde: inicioSemana(hoy), p_hasta: hoy }),
    supabase.rpc("resumen_finanzas", { p_desde: inicioMes(hoy), p_hasta: hoy }),
    supabase.rpc("finanzas_por_periodo", { p_granularidad: "day", p_desde: restarDias(hoy, 13), p_hasta: hoy }),
    supabase.rpc("finanzas_por_periodo", { p_granularidad: "week", p_desde: restarDias(hoy, 11 * 7), p_hasta: hoy }),
    supabase.rpc("finanzas_por_periodo", { p_granularidad: "month", p_desde: inicioMesesAtras(hoy, 11), p_hasta: hoy }),
  ]);

  function aResumen(data: typeof resHoy.data): ResumenPeriodo {
    const fila = data?.[0];
    if (!fila) return RESUMEN_VACIO;
    return {
      cobrado: fila.cobrado,
      inversion: fila.inversion,
      gastos: fila.gastos,
      ganancia: fila.ganancia,
      cantServicios: fila.cant_servicios,
    };
  }

  function aSerie(data: typeof serieDias.data): PuntoFinanzas[] {
    return (data ?? []).map((fila) => ({
      periodo: fila.periodo,
      cobrado: fila.cobrado,
      costos: fila.inversion + fila.gastos,
    }));
  }

  const [{ data: cobros }, { data: egresos }, { data: categorias }] = await Promise.all([
    supabase
      .from("cobros")
      .select("id, servicio_id, monto_gs, fecha, medio, nro_factura")
      .order("fecha", { ascending: false })
      .limit(LIMITE_MOVIMIENTOS),
    supabase
      .from("egresos")
      .select("id, servicio_id, tipo, categoria_id, descripcion, monto_gs, fecha, proveedor, nro_factura")
      .order("fecha", { ascending: false })
      .limit(LIMITE_MOVIMIENTOS),
    supabase.from("categorias_egreso").select("id, tipo, nombre").eq("activo", true).order("nombre"),
  ]);

  const idsServicio = [
    ...new Set([...(cobros ?? []).map((c) => c.servicio_id), ...(egresos ?? []).map((e) => e.servicio_id)].filter(
      (id): id is string => !!id,
    )),
  ];
  const { data: servicios } =
    idsServicio.length > 0 ? await supabase.from("servicios").select("id, cliente_id").in("id", idsServicio) : { data: [] };
  const mapaServicioCliente = new Map((servicios ?? []).map((s) => [s.id, s.cliente_id]));

  const idsCliente = [...new Set((servicios ?? []).map((s) => s.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0 ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente) : { data: [] };
  const mapaCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));
  const mapaCategoria = new Map((categorias ?? []).map((c) => [c.id, c.nombre]));

  function nombreClientePorServicio(servicioId: string | null): string | null {
    if (!servicioId) return null;
    const clienteId = mapaServicioCliente.get(servicioId);
    return clienteId ? (mapaCliente.get(clienteId) ?? null) : null;
  }

  const movimientosCobro: MovimientoFila[] = (cobros ?? []).map((c) => ({
    movId: `cobro-${c.id}`,
    clase: "cobro",
    id: c.id,
    fecha: c.fecha,
    montoGs: c.monto_gs,
    etiqueta: nombreClientePorServicio(c.servicio_id) ?? "Cobro",
    detalle: [c.medio, c.nro_factura ? `Fact. ${c.nro_factura}` : null].filter(Boolean).join(" · "),
    medio: c.medio,
    nroFactura: c.nro_factura,
  }));

  const movimientosEgreso: MovimientoFila[] = (egresos ?? []).map((e) => ({
    movId: `egreso-${e.id}`,
    clase: "egreso",
    id: e.id,
    fecha: e.fecha,
    montoGs: e.monto_gs,
    etiqueta:
      e.descripcion ||
      (e.categoria_id ? mapaCategoria.get(e.categoria_id) : undefined) ||
      nombreClientePorServicio(e.servicio_id) ||
      "Gasto",
    detalle: [
      e.tipo === "material" ? "Material" : "Operativo",
      e.categoria_id ? mapaCategoria.get(e.categoria_id) : null,
      nombreClientePorServicio(e.servicio_id),
      e.proveedor,
    ]
      .filter(Boolean)
      .join(" · "),
    tipoEgreso: e.tipo,
    categoriaId: e.categoria_id,
    descripcion: e.descripcion,
    proveedor: e.proveedor,
    nroFactura: e.nro_factura,
  }));

  const movimientos = [...movimientosCobro, ...movimientosEgreso].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <h1 className="text-xl font-bold text-marino">Finanzas</h1>

      <ResumenTarjetas
        datos={{
          hoy: aResumen(resHoy.data),
          semana: aResumen(resSemana.data),
          mes: aResumen(resMes.data),
        }}
      />

      <GraficoFinanzas
        series={{
          dia: aSerie(serieDias.data),
          semana: aSerie(serieSemanas.data),
          mes: aSerie(serieMeses.data),
        }}
      />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-marino">Movimientos (ingresos y egresos)</h2>
        <MovimientosLista movimientos={movimientos} categorias={categorias ?? []} />
      </section>
    </div>
  );
}
