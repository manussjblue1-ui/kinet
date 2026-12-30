import { z } from "zod";

export const tipoEgreso = z.enum(["material", "operativo"]);

export const cobroSchema = z.object({
  montoGs: z.number().int("El monto debe ser un número entero de guaraníes").positive(),
  fecha: z.string().trim().min(1, "La fecha es obligatoria"),
  medio: z.string().trim().max(60).optional().or(z.literal("")),
  nroFactura: z.string().trim().max(60).optional().or(z.literal("")),
  cuentaId: z.string().uuid().optional(),
});

export const egresoSchema = z.object({
  tipo: tipoEgreso,
  categoriaId: z.string().uuid().optional(),
  descripcion: z.string().trim().max(500).optional().or(z.literal("")),
  montoGs: z.number().int("El monto debe ser un número entero de guaraníes").positive(),
  fecha: z.string().trim().min(1, "La fecha es obligatoria"),
  proveedor: z.string().trim().max(200).optional().or(z.literal("")),
  nroFactura: z.string().trim().max(60).optional().or(z.literal("")),
  cuentaId: z.string().uuid().optional(),
});

export type CobroInput = z.infer<typeof cobroSchema>;
export type EgresoInput = z.infer<typeof egresoSchema>;
