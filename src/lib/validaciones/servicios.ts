import { z } from "zod";

export const tipoServicio = z.enum(["instalacion", "mantenimiento", "reparacion", "diagnostico", "otro"]);
export const estadoServicio = z.enum(["pendiente", "en_curso", "completado", "cancelado"]);

export const servicioSchema = z.object({
  ubicacionId: z.string().uuid().optional(),
  equipoId: z.string().uuid().optional(),
  tipo: tipoServicio,
  esReclamo: z.boolean().default(false),
  estado: estadoServicio,
  fecha: z.string().trim().min(1, "La fecha es obligatoria"),
  descripcion: z.string().trim().max(2000).optional().or(z.literal("")),
  notas: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type ServicioInput = z.infer<typeof servicioSchema>;
