const FORMATEADOR_GS = new Intl.NumberFormat("es-PY", { maximumFractionDigits: 0 });
const FORMATEADOR_GS_COMPACTO = new Intl.NumberFormat("es-PY", { notation: "compact", maximumFractionDigits: 1 });

/** 1234567 -> "1.234.567" */
export function formatearGs(valor: number | bigint): string {
  return `${FORMATEADOR_GS.format(valor)} Gs.`;
}

/** 1234567 -> "1,2 M" (para ejes de gráfico, donde el valor completo no entra) */
export function formatearGsCompacto(valor: number): string {
  return FORMATEADOR_GS_COMPACTO.format(valor);
}
