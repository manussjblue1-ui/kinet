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
