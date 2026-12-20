import { z } from "zod";

export const ubicacionSchema = z.object({
  id: z.string().uuid().optional(),
  nombre: z.string().trim().max(120).optional().or(z.literal("")),
  direccion: z.string().trim().max(240).optional().or(z.literal("")),
  ciudad: z.string().trim().max(120).optional().or(z.literal("")),
  referencia: z.string().trim().max(240).optional().or(z.literal("")),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const clienteSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(200),
  ruc: z.string().trim().max(20).optional().or(z.literal("")),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  correo: z.string().trim().email("Correo inválido").optional().or(z.literal("")),
  notas: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type UbicacionInput = z.infer<typeof ubicacionSchema>;
export type ClienteInput = z.infer<typeof clienteSchema>;
