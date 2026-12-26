import { z } from "zod";

export const unidadInventario = z.enum(["unidades", "galones", "litros", "kilogramos", "metros", "cajas"]);

const decimalPositivo = z.number().finite().positive("La cantidad debe ser mayor a cero");
const fecha = z.string().trim().min(1, "La fecha es obligatoria");

export const materialInventarioSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(200),
  categoria: z.string().trim().max(120).optional().or(z.literal("")),
  unidad: unidadInventario,
  permiteDecimales: z.boolean(),
  cantidadInicial: z.number().finite().nonnegative(),
  costoInicialGs: z.number().finite().nonnegative().optional(),
  fechaEfectiva: fecha,
  proveedor: z.string().trim().max(200).optional().or(z.literal("")),
  observaciones: z.string().trim().max(1000).optional().or(z.literal("")),
}).superRefine((valor, contexto) => {
  if (!valor.permiteDecimales && !Number.isInteger(valor.cantidadInicial)) {
    contexto.addIssue({ code: "custom", path: ["cantidadInicial"], message: "Este material solo admite cantidades enteras" });
  }
  if (valor.cantidadInicial > 0 && valor.costoInicialGs === undefined) {
    contexto.addIssue({ code: "custom", path: ["costoInicialGs"], message: "El costo es obligatorio cuando hay existencias iniciales" });
  }
});

export const reposicionInventarioSchema = z.object({
  cantidad: decimalPositivo,
  costoUnitarioGs: z.number().finite().nonnegative("El costo debe ser cero o mayor"),
  fechaEfectiva: fecha,
  proveedor: z.string().trim().max(200).optional().or(z.literal("")),
  observaciones: z.string().trim().max(1000).optional().or(z.literal("")),
  modoFinanciero: z.enum(["solo_inventario", "nuevo_egreso", "egreso_existente"]),
  egresoId: z.string().uuid().optional(),
  medioEgreso: z.string().trim().max(60).optional().or(z.literal("")),
}).superRefine((valor, contexto) => {
  if (valor.modoFinanciero === "egreso_existente" && !valor.egresoId) {
    contexto.addIssue({ code: "custom", path: ["egresoId"], message: "Elegí el egreso existente" });
  }
});

export const consumoInventarioSchema = z.object({
  cantidad: decimalPositivo,
  fechaEfectiva: fecha,
  cotizacionId: z.string().uuid().optional(),
  observaciones: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type MaterialInventarioInput = z.infer<typeof materialInventarioSchema>;
export type ReposicionInventarioInput = z.infer<typeof reposicionInventarioSchema>;
export type ConsumoInventarioInput = z.infer<typeof consumoInventarioSchema>;
