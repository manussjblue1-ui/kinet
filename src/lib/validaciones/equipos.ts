import { z } from "zod";

export const equipoSchema = z.object({
  marca: z.string().trim().max(120).optional().or(z.literal("")),
  modelo: z.string().trim().min(1, "El modelo es obligatorio").max(120),
  kva: z.number().positive().optional(),
  numeroSerie: z.string().trim().max(120).optional().or(z.literal("")),
  fechaInstalacion: z.string().trim().optional().or(z.literal("")),
  proximoMantenimiento: z.string().trim().optional().or(z.literal("")),
  notas: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type EquipoInput = z.infer<typeof equipoSchema>;
