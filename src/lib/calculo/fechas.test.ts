import { describe, expect, it } from "vitest";
import { inicioSemana, inicioMes, restarDias, inicioMesesAtras } from "./fechas";

describe("inicioSemana", () => {
  it("un lunes es el inicio de su propia semana", () => {
    expect(inicioSemana("2026-12-21")).toBe("2026-12-21"); // lunes
  });
  it("un domingo pertenece a la semana que empezó el lunes anterior", () => {
    expect(inicioSemana("2026-12-27")).toBe("2026-12-21"); // domingo
  });
  it("un miércoles retrocede hasta el lunes de esa semana", () => {
    expect(inicioSemana("2026-12-23")).toBe("2026-12-21");
  });
});

describe("inicioMes", () => {
  it("devuelve el día 1 del mes", () => {
    expect(inicioMes("2026-12-21")).toBe("2026-12-01");
    expect(inicioMes("2026-01-31")).toBe("2026-01-01");
  });
});

describe("restarDias", () => {
  it("resta días cruzando el límite de mes", () => {
    expect(restarDias("2026-01-01", 1)).toBe("2025-12-31");
  });
});

describe("inicioMesesAtras", () => {
  it("retrocede N meses y fija el día 1", () => {
    expect(inicioMesesAtras("2026-12-21", 11)).toBe("2026-01-01");
    expect(inicioMesesAtras("2026-03-15", 2)).toBe("2026-01-01");
  });
});
