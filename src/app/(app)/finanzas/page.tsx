import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { hoyParaguay, inicioSemana, inicioMes, restarDias, inicioMesesAtras } from "@/lib/calculo/fechas";
import { BannerTitulo } from "@/components/banner-titulo";
import { ControlSegmentado, claseItemSegmentado } from "@/components/ui/control-segmentado";
import { Icono } from "@/components/nav-links";
import Link from "next/link";
import { ResumenTarjetas, type ResumenPeriodo } from "./resumen-tarjetas";
import { GraficoFinanzas, type PuntoFinanzas } from "./grafico-finanzas";
import { MovimientosLista, type MovimientoFila } from "./movimientos-lista";
import { AccionesFinanzas } from "./acciones-finanzas";
import { PresupuestosPendientes, type PresupuestoPendiente } from "./presupuestos-pendientes";
import { TesoreriaCuentas, type CuentaConSaldo } from "./tesoreria-cuentas";

const RESUMEN_VACIO: ResumenPeriodo = { cobrado: 0, inversion: 0, gastos: 0, ganancia: 0, cantServicios: 0 };
const LIMITE_MOVIMIENTOS = 80;

type Vista = "ambos" | "ingresos" | "egresos";
const VISTAS: Vista[] = ["ambos", "ingresos", "egresos"];
const ETIQUETA_VISTA: Record<Vista, string> = { ambos: "Ambos", ingresos: "Ingresos", egresos: "Egresos" };

export default async function PaginaFinanzas({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string }>;
}) {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/cotizaciones");

  const { vista: vistaParam } = await searchParams;
  const vista = VISTAS.find((v) => v === vistaParam) ?? "ambos";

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

  const errorIndicadores = Boolean(resHoy.error || resSemana.error || resMes.error);
  const errorGrafico = Boolean(serieDias.error || serieSemanas.error || serieMeses.error);

  const [
    { data: cobros, error: errorCobros },
    { data: egresos, error: errorEgresos },
    { data: categorias },
    { data: clientes },
    { data: cuentasFilas },
  ] = await Promise.all([
    vista !== "egresos"
      ? supabase
          .from("cobros")
          .select("id, servicio_id, monto_gs, fecha, medio, nro_factura, cuenta_id")
          .order("fecha", { ascending: false })
          .limit(LIMITE_MOVIMIENTOS)
      : Promise.resolve({ data: [], error: null }),
    vista !== "ingresos"
      ? supabase
          .from("egresos")
          .select("id, servicio_id, tipo, categoria_id, descripcion, monto_gs, fecha, proveedor, nro_factura, cuenta_id")
          .order("fecha", { ascending: false })
          .limit(LIMITE_MOVIMIENTOS)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("categorias_egreso").select("id, tipo, nombre").eq("activo", true).order("nombre"),
    supabase.from("clientes").select("id, nombre").eq("activo", true).order("nombre").limit(500),
    supabase.from("cuentas").select("id, nombre, diseno, saldo_inicial_gs, actualizado_por, actualizado_en").order("orden"),
  ]);
  const errorMovimientos = Boolean(errorCobros || errorEgresos);
  const cuentas = (cuentasFilas ?? []).map((c) => ({ id: c.id, nombre: c.nombre }));

  // Saldo real = saldo inicial + todos los cobros asignados - todos los egresos asignados a
  // esa cuenta — no solo los que entran en el LIMITE_MOVIMIENTOS de arriba, por eso es una
  // consulta aparte (solo trae las 2 columnas que hacen falta para sumar).
  const idsCuenta = (cuentasFilas ?? []).map((c) => c.id);
  const [{ data: cobrosParaSaldo }, { data: egresosParaSaldo }] =
    idsCuenta.length > 0
      ? await Promise.all([
          supabase.from("cobros").select("cuenta_id, monto_gs").not("cuenta_id", "is", null),
          supabase.from("egresos").select("cuenta_id, monto_gs").not("cuenta_id", "is", null),
        ])
      : [{ data: [] }, { data: [] }];

  const saldoPorCuenta = new Map<string, number>();
  for (const c of cobrosParaSaldo ?? []) {
    saldoPorCuenta.set(c.cuenta_id!, (saldoPorCuenta.get(c.cuenta_id!) ?? 0) + c.monto_gs);
  }
  for (const e of egresosParaSaldo ?? []) {
    saldoPorCuenta.set(e.cuenta_id!, (saldoPorCuenta.get(e.cuenta_id!) ?? 0) - e.monto_gs);
  }

  const idsPerfilCuentas = [...new Set((cuentasFilas ?? []).map((c) => c.actualizado_por).filter((id): id is string => !!id))];
  const { data: perfilesCuentas } =
    idsPerfilCuentas.length > 0 ? await supabase.from("perfiles").select("id, nombre").in("id", idsPerfilCuentas) : { data: [] };
  const mapaPerfilCuenta = new Map((perfilesCuentas ?? []).map((p) => [p.id, p.nombre]));

  const cuentasConSaldo: CuentaConSaldo[] = (cuentasFilas ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    diseno: c.diseno,
    saldoInicialGs: c.saldo_inicial_gs,
    saldoGs: c.saldo_inicial_gs + (saldoPorCuenta.get(c.id) ?? 0),
    actualizadoPorNombre: c.actualizado_por ? (mapaPerfilCuenta.get(c.actualizado_por) ?? null) : null,
    actualizadoEn: c.actualizado_en,
  }));

  const idsServicio = [
    ...new Set([...(cobros ?? []).map((c) => c.servicio_id), ...(egresos ?? []).map((e) => e.servicio_id)].filter(
      (id): id is string => !!id,
    )),
  ];
  const { data: servicios } =
    idsServicio.length > 0 ? await supabase.from("servicios").select("id, cliente_id").in("id", idsServicio) : { data: [] };
  const mapaServicioCliente = new Map((servicios ?? []).map((s) => [s.id, s.cliente_id]));

  const idsClienteDeServicios = [...new Set((servicios ?? []).map((s) => s.cliente_id))];
  const { data: clientesDeServicios } =
    idsClienteDeServicios.length > 0
      ? await supabase.from("clientes").select("id, nombre").in("id", idsClienteDeServicios)
      : { data: [] };
  const mapaCliente = new Map((clientesDeServicios ?? []).map((c) => [c.id, c.nombre]));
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
    cuentaId: c.cuenta_id,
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
    cuentaId: e.cuenta_id,
  }));

  const movimientos = [...movimientosCobro, ...movimientosEgreso].sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

  // Presupuestos aceptados sin ningún cobro confirmado todavía (solo tiene sentido en ingresos/ambos).
  let pendientes: PresupuestoPendiente[] = [];
  if (vista !== "egresos") {
    const { data: aceptadas } = await supabase
      .from("cotizaciones")
      .select("id, codigo, cliente_id, ubicacion_id, total_gs, fecha")
      .eq("estado", "aceptada")
      .order("fecha", { ascending: false })
      .limit(200);

    const idsCotizacion = (aceptadas ?? []).map((c) => c.id);
    const { data: serviciosDeCotizacion } =
      idsCotizacion.length > 0
        ? await supabase.from("servicios").select("id, cotizacion_id").in("cotizacion_id", idsCotizacion)
        : { data: [] };

    const idsServicioDeCotizacion = (serviciosDeCotizacion ?? []).map((s) => s.id);
    const { data: cobrosDeEsosServicios } =
      idsServicioDeCotizacion.length > 0
        ? await supabase.from("cobros").select("servicio_id").in("servicio_id", idsServicioDeCotizacion)
        : { data: [] };
    const serviciosConCobro = new Set((cobrosDeEsosServicios ?? []).map((c) => c.servicio_id));

    const mapaServicioPorCotizacion = new Map<string, string>();
    for (const s of serviciosDeCotizacion ?? []) {
      if (!mapaServicioPorCotizacion.has(s.cotizacion_id!)) mapaServicioPorCotizacion.set(s.cotizacion_id!, s.id);
    }

    const idsClienteAceptadas = [...new Set((aceptadas ?? []).map((c) => c.cliente_id))];
    const { data: clientesAceptadas } =
      idsClienteAceptadas.length > 0
        ? await supabase.from("clientes").select("id, nombre").in("id", idsClienteAceptadas)
        : { data: [] };
    const mapaClienteAceptadas = new Map((clientesAceptadas ?? []).map((c) => [c.id, c.nombre]));

    pendientes = (aceptadas ?? [])
      .filter((c) => {
        const servicioId = mapaServicioPorCotizacion.get(c.id);
        return !servicioId || !serviciosConCobro.has(servicioId);
      })
      .map((c) => ({
        cotizacionId: c.id,
        codigo: c.codigo,
        clienteId: c.cliente_id,
        clienteNombre: mapaClienteAceptadas.get(c.cliente_id) ?? "Cliente",
        ubicacionId: c.ubicacion_id,
        totalGs: c.total_gs,
        fecha: c.fecha,
        servicioExistenteId: mapaServicioPorCotizacion.get(c.id) ?? null,
      }));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 pb-8 md:p-6">
      <BannerTitulo
        subtitulo="Control de ingresos, egresos y resultados"
        icono={
          <Icono>
            <path d="M4 19h16 M8 19v-6 M13 19v-10 M18 19v-4" />
          </Icono>
        }
      >
        Finanzas
      </BannerTitulo>

      <ResumenTarjetas
        datos={{
          hoy: aResumen(resHoy.data),
          semana: aResumen(resSemana.data),
          mes: aResumen(resMes.data),
        }}
        error={errorIndicadores}
      />

      <GraficoFinanzas
        series={{
          dia: aSerie(serieDias.data),
          semana: aSerie(serieSemanas.data),
          mes: aSerie(serieMeses.data),
        }}
        error={errorGrafico}
      />

      <ControlSegmentado>
        {VISTAS.map((v) => (
          <Link key={v} href={`/finanzas?vista=${v}`} role="tab" aria-selected={v === vista} className={claseItemSegmentado(v === vista)}>
            {ETIQUETA_VISTA[v]}
          </Link>
        ))}
      </ControlSegmentado>

      <TesoreriaCuentas cuentas={cuentasConSaldo} />

      <AccionesFinanzas clientes={clientes ?? []} categorias={categorias ?? []} cuentas={cuentas} />

      {vista !== "egresos" && <PresupuestosPendientes pendientes={pendientes} cuentas={cuentas} />}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-marino">Movimientos</h2>
        <MovimientosLista
          movimientos={movimientos}
          categorias={categorias ?? []}
          cuentas={cuentas}
          vista={vista}
          error={errorMovimientos}
        />
      </section>
    </div>
  );
}
