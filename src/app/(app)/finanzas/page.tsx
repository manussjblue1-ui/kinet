import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { hoyParaguay, inicioSemana, inicioMes, restarDias, inicioMesesAtras } from "@/lib/calculo/fechas";
import { ResumenTarjetas, type ResumenPeriodo } from "./resumen-tarjetas";
import { GraficoFinanzas, type PuntoFinanzas } from "./grafico-finanzas";

const RESUMEN_VACIO: ResumenPeriodo = { cobrado: 0, inversion: 0, gastos: 0, ganancia: 0, cantServicios: 0 };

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
    </div>
  );
}
