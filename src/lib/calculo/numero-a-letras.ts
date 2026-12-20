const UNIDADES_0_29 = [
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
  "diez", "once", "doce", "trece", "catorce", "quince",
  "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte",
  "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco",
  "veintiséis", "veintisiete", "veintiocho", "veintinueve",
] as const;

const DECENAS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"] as const;

const CENTENAS = [
  "", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos",
  "seiscientos", "setecientos", "ochocientos", "novecientos",
] as const;

/** 0-99 */
function dosDigitos(n: number): string {
  if (n < 30) return UNIDADES_0_29[n];
  const decena = Math.floor(n / 10);
  const resto = n % 10;
  return resto === 0 ? DECENAS[decena] : `${DECENAS[decena]} y ${UNIDADES_0_29[resto]}`;
}

/** 0-999 */
function tresDigitos(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cien";
  if (n < 100) return dosDigitos(n);
  const centena = Math.floor(n / 100);
  const resto = n % 100;
  const palabraCentena = centena === 1 ? "ciento" : CENTENAS[centena];
  return resto === 0 ? palabraCentena : `${palabraCentena} ${dosDigitos(resto)}`;
}

/** "veintiuno" -> "veintiún", "treinta y uno" -> "treinta y un", antes de "mil" o "millón(es)" */
function apocopeUno(palabras: string): string {
  if (palabras.endsWith("veintiuno")) return palabras.slice(0, -"veintiuno".length) + "veintiún";
  if (palabras.endsWith("uno")) return palabras.slice(0, -"uno".length) + "un";
  return palabras;
}

/** 0 - 999.999 */
function menorAUnMillon(n: number): string {
  const miles = Math.floor(n / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (miles > 0) {
    partes.push(miles === 1 ? "mil" : `${apocopeUno(tresDigitos(miles))} mil`);
  }
  if (resto > 0) {
    partes.push(tresDigitos(resto));
  }
  return partes.join(" ");
}

/**
 * Convierte un entero no negativo a palabras en español (hasta 999.999.999.999).
 * Pensado para montos en guaraníes: sin decimales.
 */
export function numeroALetras(valor: number | bigint | string): string {
  const n = typeof valor === "bigint" ? Number(valor) : typeof valor === "string" ? Number(valor) : valor;
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
    throw new Error(`numeroALetras: se esperaba un entero no negativo, se recibió ${String(valor)}`);
  }
  if (n === 0) return "cero";
  if (n >= 1_000_000_000_000) {
    throw new Error("numeroALetras: el monto supera el máximo soportado (1 billón)");
  }

  const millones = Math.floor(n / 1_000_000);
  const resto = n % 1_000_000;

  const partes: string[] = [];
  if (millones > 0) {
    partes.push(millones === 1 ? "un millón" : `${apocopeUno(menorAUnMillon(millones))} millones`);
  }
  const restoPalabras = menorAUnMillon(resto);
  if (restoPalabras) partes.push(restoPalabras);

  return partes.join(" ");
}

/** Formato para el PDF de cotización, ej.: "Guaraníes tres millones novecientos setenta y tres mil doscientos" */
export function montoEnLetrasGs(valor: number | bigint | string): string {
  return `Guaraníes ${numeroALetras(valor)}`;
}
