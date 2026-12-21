import { describe, expect, it } from "vitest";
import {
  inicioSemana,
  inicioMes,
  restarDias,
  inicioMesesAtras,
  sumarDias,
  sumarMeses,
  finDeMes,
  rangoGrillaMes,
  diasEntre,
} from "./fechas";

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

describe("sumarDias", () => {
  it("suma días cruzando el límite de mes", () => {
    expect(sumarDias("2025-12-31", 1)).toBe("2026-01-01");
  });
});

describe("sumarMeses", () => {
  it("avanza N meses y fija el día 1", () => {
    expect(sumarMeses("2026-01-01", 11)).toBe("2026-12-01");
  });
});

describe("finDeMes", () => {
  it("devuelve el último día del mes", () => {
    expect(finDeMes("2026-02-05")).toBe("2026-02-28");
    expect(finDeMes("2026-12-01")).toBe("2026-12-31");
  });
});

describe("rangoGrillaMes", () => {
  it("cubre el mes completo en semanas de lunes a domingo", () => {
    const { desde, hasta } = rangoGrillaMes("2026-12-21");
    expect(desde).toBe("2026-11-30"); // lunes antes del 1 de diciembre
    expect(hasta).toBe("2027-01-03"); // domingo después del 31 de diciembre
  });
});

describe("diasEntre", () => {
  it("incluye ambos extremos", () => {
    expect(diasEntre("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });
});
