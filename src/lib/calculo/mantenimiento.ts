export type UrgenciaMantenimiento = "vencido" | "proximo" | "cercano" | "lejano";

const DIAS_PROXIMO = 45;
const DIAS_CERCANO = 90;

export function diferenciaDias(fechaIso: string, hoyIso: string): number {
  const fecha = new Date(`${fechaIso}T00:00:00`);
  const hoy = new Date(`${hoyIso}T00:00:00`);
  return Math.round((fecha.getTime() - hoy.getTime()) / 86_400_000);
}

/** Clasifica qué tan urgente es el próximo mantenimiento de un equipo. */
export function clasificarUrgencia(proximoMantenimiento: string, hoyIso: string): UrgenciaMantenimiento {
  const dias = diferenciaDias(proximoMantenimiento, hoyIso);
  if (dias < 0) return "vencido";
  if (dias <= DIAS_PROXIMO) return "proximo";
  if (dias <= DIAS_CERCANO) return "cercano";
  return "lejano";
}

/** "Vencido hace 5 días" / "Hoy" / "En 12 días" */
export function describirDias(proximoMantenimiento: string, hoyIso: string): string {
  const dias = diferenciaDias(proximoMantenimiento, hoyIso);
  if (dias === 0) return "Hoy";
  if (dias > 0) return `En ${dias} día${dias === 1 ? "" : "s"}`;
  const vencidos = Math.abs(dias);
  return `Vencido hace ${vencidos} día${vencidos === 1 ? "" : "s"}`;
}

export type ColorMantenimiento = "rojo" | "naranja" | "amarillo" | "verde";

/** Color del marcador en el mapa según los días que faltan para el próximo mantenimiento. */
export function colorPorDiasRestantes(proximoMantenimiento: string, hoyIso: string): ColorMantenimiento {
  const dias = diferenciaDias(proximoMantenimiento, hoyIso);
  if (dias <= 7) return "rojo";
  if (dias <= 15) return "naranja";
  if (dias <= 45) return "amarillo";
  return "verde";
}

export const HEX_COLOR_MANTENIMIENTO: Record<ColorMantenimiento, string> = {
  rojo: "#ef4444",
  naranja: "#f97316",
  amarillo: "#eab308",
  verde: "#22c55e",
};
