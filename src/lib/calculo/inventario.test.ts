import { describe, expect, it } from "vitest";
import { previsualizarConsumo, previsualizarReposicion } from "./inventario";

describe("previsualizarReposicion", () => {
  it("calcula el promedio ponderado del caso de negocio sin redondeo prematuro", () => {
    // 10 × 200.000; consumo 3; reposición 4 × 180.000.
    const resultado = previsualizarReposicion(7, 200_000, 4, 180_000);
    expect(resultado.existenciasPosteriores).toBe("11");
    expect(resultado.valorPosteriorGs).toBe("2120000");
    expect(resultado.costoPromedioGs).toBe("192727.272727");
  });

  it("admite cantidades decimales", () => {
    const resultado = previsualizarReposicion("1.5", "100.25", "0.5", "200.75");
    expect(resultado.existenciasPosteriores).toBe("2");
    expect(resultado.valorPosteriorGs).toBe("250.75");
    expect(resultado.costoPromedioGs).toBe("125.375");
  });
});

describe("previsualizarConsumo", () => {
  it("resta consumo parcial y rechaza el que excede el saldo", () => {
    expect(previsualizarConsumo("10", "3")).toBe("7");
    expect(() => previsualizarConsumo("2", "2.001")).toThrow("Stock insuficiente");
  });
});
