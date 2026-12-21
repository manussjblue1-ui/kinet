const ZONA_PARAGUAY = "America/Asuncion";

/** Fecha de hoy en la zona horaria de Paraguay, como "YYYY-MM-DD". */
export function hoyParaguay(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_PARAGUAY }).format(new Date());
}

function aFecha(fechaIso: string): Date {
  return new Date(`${fechaIso}T00:00:00`);
}

function aIso(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

/** Lunes de la semana que contiene fechaIso (la semana empieza el lunes, igual que en SQL). */
export function inicioSemana(fechaIso: string): string {
  const fecha = aFecha(fechaIso);
  const diaSemana = fecha.getDay(); // 0 = domingo, 1 = lunes, ...
  const diasDesdeLunes = diaSemana === 0 ? 6 : diaSemana - 1;
  fecha.setDate(fecha.getDate() - diasDesdeLunes);
  return aIso(fecha);
}

/** Primer día del mes que contiene fechaIso. */
export function inicioMes(fechaIso: string): string {
  const fecha = aFecha(fechaIso);
  fecha.setDate(1);
  return aIso(fecha);
}

export function restarDias(fechaIso: string, cantidad: number): string {
  const fecha = aFecha(fechaIso);
  fecha.setDate(fecha.getDate() - cantidad);
  return aIso(fecha);
}

/** Primer día del mes, cantidad de meses atrás (para armar rangos de "últimos N meses"). */
export function inicioMesesAtras(fechaIso: string, cantidad: number): string {
  const fecha = aFecha(fechaIso);
  fecha.setDate(1);
  fecha.setMonth(fecha.getMonth() - cantidad);
  return aIso(fecha);
}
