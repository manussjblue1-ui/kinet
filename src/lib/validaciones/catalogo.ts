import { z } from "zod";

export const tipoCatalogoItem = z.enum(["servicio", "mano_obra", "repuesto"]);
export const ivaTipo = z.enum(["10", "5", "exento"]);

export const catalogoItemSchema = z.object({
  tipo: tipoCatalogoItem,
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(200),
  descripcion: z.string().trim().max(2000).optional().or(z.literal("")),
  kva: z.number().positive().optional(),
  precioGs: z.number().int("El precio debe ser un número entero de guaraníes").nonnegative(),
  ivaTipo,
  observacionesDefault: z.array(z.string().trim().min(1)).default([]),
  plazoDefault: z.string().trim().max(120).optional().or(z.literal("")),
  activo: z.boolean().default(true),
  cantidadStock: z.number().int("La cantidad debe ser un número entero").nonnegative().default(0),
});

export type CatalogoItemInput = z.infer<typeof catalogoItemSchema>;
