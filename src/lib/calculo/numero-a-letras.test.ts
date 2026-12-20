import { describe, expect, it } from "vitest";
import { numeroALetras, montoEnLetrasGs } from "./numero-a-letras";

describe("numeroALetras", () => {
  it.each([
    [0, "cero"],
    [1, "uno"],
    [15, "quince"],
    [21, "veintiuno"],
    [29, "veintinueve"],
    [30, "treinta"],
    [31, "treinta y uno"],
    [100, "cien"],
    [101, "ciento uno"],
    [200, "doscientos"],
    [999, "novecientos noventa y nueve"],
    [1000, "mil"],
    [1001, "mil uno"],
    [1021, "mil veintiuno"],
    [21000, "veintiún mil"],
    [100000, "cien mil"],
    [999000, "novecientos noventa y nueve mil"],
    [1_000_000, "un millón"],
    [2_000_000, "dos millones"],
    [21_000_000, "veintiún millones"],
    [101_000_000, "ciento un millones"],
    [1_234_567, "un millón doscientos treinta y cuatro mil quinientos sesenta y siete"],
    // Ejemplo real del catálogo (supabase/seed.sql): mantenimiento de 33 kVA
    [3_973_200, "tres millones novecientos setenta y tres mil doscientos"],
  ])("%i -> %s", (valor, esperado) => {
    expect(numeroALetras(valor)).toBe(esperado);
  });

  it("rechaza negativos y no enteros", () => {
    expect(() => numeroALetras(-1)).toThrow();
    expect(() => numeroALetras(1.5)).toThrow();
  });

  it("acepta bigint y string (como vienen de Postgres)", () => {
    expect(numeroALetras(BigInt(3_973_200))).toBe("tres millones novecientos setenta y tres mil doscientos");
    expect(numeroALetras("3973200")).toBe("tres millones novecientos setenta y tres mil doscientos");
  });
});

describe("montoEnLetrasGs", () => {
  it("antepone 'Guaraníes' y capitaliza", () => {
    expect(montoEnLetrasGs(3_973_200)).toBe("Guaraníes tres millones novecientos setenta y tres mil doscientos");
  });
});
