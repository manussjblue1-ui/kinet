const ZONA_PARAGUAY = "America/Asuncion";

/** Fecha de hoy en la zona horaria de Paraguay, como "YYYY-MM-DD". */
export function hoyParaguay(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_PARAGUAY }).format(new Date());
}

/** Saludo según la hora actual en Paraguay: "Buen día" / "Buenas tardes" / "Buenas noches". */
export function saludoSegunHora(): string {
  const hora = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONA_PARAGUAY, hour: "numeric", hourCycle: "h23" }).format(new Date()),
  );
  if (hora < 12) return "Buen día";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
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

export function sumarDias(fechaIso: string, cantidad: number): string {
  return restarDias(fechaIso, -cantidad);
}

export function sumarMeses(fechaIso: string, cantidad: number): string {
  return inicioMesesAtras(fechaIso, -cantidad);
}

/** Último día del mes que contiene fechaIso. */
export function finDeMes(fechaIso: string): string {
  const fecha = aFecha(fechaIso);
  fecha.setMonth(fecha.getMonth() + 1, 0);
  return aIso(fecha);
}

/** Rango lunes-a-domingo que cubre por completo el mes de fechaIso, para una grilla de calendario. */
export function rangoGrillaMes(fechaIso: string): { desde: string; hasta: string } {
  return {
    desde: inicioSemana(inicioMes(fechaIso)),
    hasta: sumarDias(inicioSemana(finDeMes(fechaIso)), 6),
  };
}

/** Lista de fechas ISO entre desde y hasta, ambos incluidos. */
export function diasEntre(desdeIso: string, hastaIso: string): string[] {
  const dias: string[] = [];
  let actual = aFecha(desdeIso);
  const limite = aFecha(hastaIso);
  while (actual <= limite) {
    dias.push(aIso(actual));
    actual = new Date(actual.getFullYear(), actual.getMonth(), actual.getDate() + 1);
  }
  return dias;
}

/** Primer día del mes, cantidad de meses atrás (para armar rangos de "últimos N meses"). */
export function inicioMesesAtras(fechaIso: string, cantidad: number): string {
  const fecha = aFecha(fechaIso);
  fecha.setDate(1);
  fecha.setMonth(fecha.getMonth() - cantidad);
  return aIso(fecha);
}
