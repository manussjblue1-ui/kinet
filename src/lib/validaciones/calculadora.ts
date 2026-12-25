import { z } from "zod";

export const calculoItemSchema = z.object({
  descripcion: z.string().trim().max(200),
  montoGs: z.number().int("El monto debe ser un número entero de guaraníes").positive(),
  costoGs: z.number().int().nonnegative().optional(),
  gananciaPct: z.number().nonnegative().optional(),
});

export const calculoSchema = z.object({
  nombre: z.string().trim().max(120).optional().or(z.literal("")),
  cotizacionId: z.string().uuid().optional(),
  items: z.array(calculoItemSchema).min(1, "Agregá al menos un ítem"),
});

export type CalculoItemInput = z.infer<typeof calculoItemSchema>;
export type CalculoInput = z.infer<typeof calculoSchema>;
