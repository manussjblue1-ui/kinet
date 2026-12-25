import { describe, expect, it } from "vitest";
import { clasificarUrgencia, describirDias, colorPorDiasRestantes } from "./mantenimiento";

const HOY = "2026-06-15";

describe("clasificarUrgencia", () => {
  it("fecha pasada es vencido", () => {
    expect(clasificarUrgencia("2026-06-14", HOY)).toBe("vencido");
    expect(clasificarUrgencia("2025-01-01", HOY)).toBe("vencido");
  });
  it("hoy y hasta 45 días es próximo", () => {
    expect(clasificarUrgencia("2026-06-15", HOY)).toBe("proximo");
    expect(clasificarUrgencia("2026-07-30", HOY)).toBe("proximo");
  });
  it("entre 46 y 90 días es cercano", () => {
    expect(clasificarUrgencia("2026-07-31", HOY)).toBe("cercano");
    expect(clasificarUrgencia("2026-09-13", HOY)).toBe("cercano");
  });
  it("más de 90 días es lejano", () => {
    expect(clasificarUrgencia("2026-09-14", HOY)).toBe("lejano");
  });
});

describe("describirDias", () => {
  it("hoy", () => {
    expect(describirDias("2026-06-15", HOY)).toBe("Hoy");
  });
  it("futuro", () => {
    expect(describirDias("2026-06-16", HOY)).toBe("En 1 día");
    expect(describirDias("2026-06-25", HOY)).toBe("En 10 días");
  });
  it("pasado", () => {
    expect(describirDias("2026-06-14", HOY)).toBe("Vencido hace 1 día");
    expect(describirDias("2026-06-05", HOY)).toBe("Vencido hace 10 días");
  });
});

describe("colorPorDiasRestantes", () => {
  it("vencido o hasta 7 días es rojo", () => {
    expect(colorPorDiasRestantes("2026-06-14", HOY)).toBe("rojo");
    expect(colorPorDiasRestantes("2026-06-22", HOY)).toBe("rojo");
  });
  it("entre 8 y 15 días es naranja", () => {
    expect(colorPorDiasRestantes("2026-06-23", HOY)).toBe("naranja");
    expect(colorPorDiasRestantes("2026-06-30", HOY)).toBe("naranja");
  });
  it("entre 16 y 45 días es amarillo", () => {
    expect(colorPorDiasRestantes("2026-07-01", HOY)).toBe("amarillo");
    expect(colorPorDiasRestantes("2026-07-30", HOY)).toBe("amarillo");
  });
  it("más de 45 días es verde", () => {
    expect(colorPorDiasRestantes("2026-07-31", HOY)).toBe("verde");
  });
});
