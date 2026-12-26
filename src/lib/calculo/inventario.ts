/**
 * Previews de inventario. PostgreSQL numeric es la fuente de verdad; la UI
 * normaliza a la misma precisión visible y nunca persiste estos resultados.
 */
const PRECISION_CANTIDAD = 3;
const PRECISION_COSTO = 6;

function decimal(valor: string | number, precision: number): number {
  const texto = String(valor).trim();
  if (!/^\d+(\.\d+)?$/.test(texto)) throw new Error("Valor decimal inválido");
  const numero = Number(texto);
  if (!Number.isSafeInteger(Math.round(numero * 10 ** precision))) throw new Error("Valor fuera de rango");
  return Math.round(numero * 10 ** precision) / 10 ** precision;
}

function formato(valor: number, precision: number): string {
  return valor.toFixed(precision).replace(/\.?0+$/, "");
}

function redondear(valor: number, precision: number): number {
  return Math.round((valor + Number.EPSILON) * 10 ** precision) / 10 ** precision;
}

export interface PreviewReposicion {
  existenciasPosteriores: string;
  valorPosteriorGs: string;
  costoPromedioGs: string;
}

/** Calcula el promedio ponderado móvil para previsualizar una reposición. */
export function previsualizarReposicion(
  cantidadActual: string | number,
  costoPromedioActualGs: string | number,
  cantidadComprada: string | number,
  costoCompraUnitarioGs: string | number,
): PreviewReposicion {
  const cantidadAnterior = decimal(cantidadActual, PRECISION_CANTIDAD);
  const cantidadEntrada = decimal(cantidadComprada, PRECISION_CANTIDAD);
  const costoAnterior = decimal(costoPromedioActualGs, PRECISION_COSTO);
  const costoEntrada = decimal(costoCompraUnitarioGs, PRECISION_COSTO);
  if (cantidadEntrada <= 0 || cantidadAnterior < 0) throw new Error("Las cantidades deben ser válidas");

  const valorAnterior = redondear(cantidadAnterior * costoAnterior, PRECISION_COSTO);
  const valorEntrada = redondear(cantidadEntrada * costoEntrada, PRECISION_COSTO);
  const cantidadPosterior = redondear(cantidadAnterior + cantidadEntrada, PRECISION_CANTIDAD);
  const valorPosterior = redondear(valorAnterior + valorEntrada, PRECISION_COSTO);
  const costoPromedio = redondear(valorPosterior / cantidadPosterior, PRECISION_COSTO);

  return {
    existenciasPosteriores: formato(cantidadPosterior, PRECISION_CANTIDAD),
    valorPosteriorGs: formato(valorPosterior, PRECISION_COSTO),
    costoPromedioGs: formato(costoPromedio, PRECISION_COSTO),
  };
}

export function previsualizarConsumo(cantidadDisponible: string | number, cantidadUsada: string | number): string {
  const disponible = decimal(cantidadDisponible, PRECISION_CANTIDAD);
  const usada = decimal(cantidadUsada, PRECISION_CANTIDAD);
  if (usada <= 0 || usada > disponible) throw new Error("Stock insuficiente");
  return formato(redondear(disponible - usada, PRECISION_CANTIDAD), PRECISION_CANTIDAD);
}
