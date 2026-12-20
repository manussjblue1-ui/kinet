import { describe, expect, it } from "vitest";
import { calcularCotizacion, totalLineaGs } from "./cotizacion";

describe("totalLineaGs", () => {
  it("redondea cantidad * precio", () => {
    expect(totalLineaGs({ cantidad: 2, precioUnitGs: 1500 })).toBe(3000);
    expect(totalLineaGs({ cantidad: 1.5, precioUnitGs: 1000 })).toBe(1500);
    expect(totalLineaGs({ cantidad: 1, precioUnitGs: 999.5 })).toBe(1000);
  });
});

describe("calcularCotizacion", () => {
  it("precios con IVA incluido, sin descuento, sin redondeo (ejemplo del seed: 1 servicio de 3.973.200 Gs, IVA 10%)", () => {
    const resultado = calcularCotizacion(
      [{ cantidad: 1, precioUnitGs: 3_973_200, ivaTipo: "10" }],
      { preciosIncluyenIva: true, descuentoPct: 0, redondeoGs: 1 },
    );
    expect(resultado.subtotalGs).toBe(3_973_200);
    expect(resultado.ivaGs).toBe(Math.round(3_973_200 / 11));
    expect(resultado.descuentoGs).toBe(0);
    expect(resultado.totalGs).toBe(3_973_200);
    expect(resultado.ajusteRedondeoGs).toBe(0);
  });

  it("aplica descuento porcentual sobre el subtotal cuando el precio incluye IVA", () => {
    const resultado = calcularCotizacion(
      [{ cantidad: 1, precioUnitGs: 100_000, ivaTipo: "10" }],
      { preciosIncluyenIva: true, descuentoPct: 10, redondeoGs: 1 },
    );
    expect(resultado.subtotalGs).toBe(100_000);
    expect(resultado.descuentoGs).toBe(10_000);
    expect(resultado.totalGs).toBe(90_000);
  });

  it("suma el IVA al final cuando el precio NO incluye IVA", () => {
    const resultado = calcularCotizacion(
      [{ cantidad: 1, precioUnitGs: 100_000, ivaTipo: "10" }],
      { preciosIncluyenIva: false, descuentoPct: 0, redondeoGs: 1 },
    );
    expect(resultado.subtotalGs).toBe(100_000);
    expect(resultado.ivaGs).toBe(10_000);
    expect(resultado.totalGs).toBe(110_000);
  });

  it("redondea el total final al múltiplo configurado y registra el ajuste", () => {
    const resultado = calcularCotizacion(
      [{ cantidad: 1, precioUnitGs: 123_456, ivaTipo: "exento" }],
      { preciosIncluyenIva: true, descuentoPct: 0, redondeoGs: 1000 },
    );
    expect(resultado.totalGs).toBe(123_000);
    expect(resultado.ajusteRedondeoGs).toBe(123_000 - 123_456);
  });

  it("ítems exentos no generan IVA", () => {
    const resultado = calcularCotizacion(
      [{ cantidad: 2, precioUnitGs: 50_000, ivaTipo: "exento" }],
      { preciosIncluyenIva: true, descuentoPct: 0, redondeoGs: 1 },
    );
    expect(resultado.ivaGs).toBe(0);
    expect(resultado.totalGs).toBe(100_000);
  });

  it("suma varias líneas con distintos tipos de IVA", () => {
    const resultado = calcularCotizacion(
      [
        { cantidad: 1, precioUnitGs: 110_000, ivaTipo: "10" },
        { cantidad: 1, precioUnitGs: 105_000, ivaTipo: "5" },
        { cantidad: 1, precioUnitGs: 50_000, ivaTipo: "exento" },
      ],
      { preciosIncluyenIva: true, descuentoPct: 0, redondeoGs: 1 },
    );
    expect(resultado.subtotalGs).toBe(265_000);
    expect(resultado.ivaGs).toBe(Math.round(110_000 / 11) + Math.round(105_000 / 21));
  });
});
