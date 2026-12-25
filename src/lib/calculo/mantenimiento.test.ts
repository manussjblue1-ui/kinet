import { describe, expect, it } from "vitest";
import { clasificarUrgencia, describirDias } from "./mantenimiento";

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
