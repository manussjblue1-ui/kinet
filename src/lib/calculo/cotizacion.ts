/**
 * Réplica en TypeScript de public.recalcular_cotizacion() (ver supabase/migrations/0001_esquema_inicial.sql).
 * Se usa SOLO para previsualizar el total mientras se edita en el navegador: la fuente de verdad
 * de los montos guardados siempre es la base de datos (la calcula el trigger, no el cliente).
 */

export type IvaTipo = "10" | "5" | "exento";
export type RedondeoGs = 1 | 10 | 100 | 1000;

export interface LineaCalculo {
  cantidad: number;
  precioUnitGs: number;
  ivaTipo: IvaTipo;
}

export interface ConfigCalculoCotizacion {
  preciosIncluyenIva: boolean;
  descuentoPct: number;
  redondeoGs: RedondeoGs;
}

export interface ResultadoCotizacion {
  subtotalGs: number;
  descuentoGs: number;
  ivaGs: number;
  ajusteRedondeoGs: number;
  totalGs: number;
}

/** total_linea_gs: round(cantidad * precio_unit_gs) */
export function totalLineaGs(linea: Pick<LineaCalculo, "cantidad" | "precioUnitGs">): number {
  return Math.round(linea.cantidad * linea.precioUnitGs);
}

function factorIva(ivaTipo: IvaTipo, preciosIncluyenIva: boolean): number {
  if (preciosIncluyenIva) {
    if (ivaTipo === "10") return 1 / 11;
    if (ivaTipo === "5") return 1 / 21;
    return 0;
  }
  if (ivaTipo === "10") return 0.1;
  if (ivaTipo === "5") return 0.05;
  return 0;
}

export function calcularCotizacion(
  lineas: LineaCalculo[],
  config: ConfigCalculoCotizacion,
): ResultadoCotizacion {
  const f = 1 - config.descuentoPct / 100;

  let subtotalGs = 0;
  let ivaGs = 0;
  for (const linea of lineas) {
    const totalLinea = totalLineaGs(linea);
    subtotalGs += totalLinea;
    ivaGs += Math.round(totalLinea * f * factorIva(linea.ivaTipo, config.preciosIncluyenIva));
  }

  const descuentoGs = Math.round((subtotalGs * config.descuentoPct) / 100);
  const exacto = config.preciosIncluyenIva
    ? subtotalGs - descuentoGs
    : subtotalGs - descuentoGs + ivaGs;
  const totalGs = Math.round(exacto / config.redondeoGs) * config.redondeoGs;
  const ajusteRedondeoGs = totalGs - exacto;

  return { subtotalGs, descuentoGs, ivaGs, ajusteRedondeoGs, totalGs };
}
