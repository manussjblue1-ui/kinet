const FORMATEADOR_GS = new Intl.NumberFormat("es-PY", { maximumFractionDigits: 0 });

/** 1234567 -> "1.234.567" */
export function formatearGs(valor: number | bigint): string {
  return `${FORMATEADOR_GS.format(valor)} Gs.`;
}
