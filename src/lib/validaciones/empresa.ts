import { z } from "zod";

export const organizacionSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(200),
  ruc: z.string().trim().max(20).optional().or(z.literal("")),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  correo: z.string().trim().email("Correo inválido").optional().or(z.literal("")),
  direccion: z.string().trim().max(240).optional().or(z.literal("")),
  eslogan: z.string().trim().max(200).optional().or(z.literal("")),
  firmanteNombre: z.string().trim().max(120).optional().or(z.literal("")),
  firmanteCargo: z.string().trim().max(120).optional().or(z.literal("")),
});

export const configuracionSchema = z.object({
  prefijoCotizacion: z.string().trim().min(1, "El prefijo es obligatorio").max(20),
  ivaDefecto: z.enum(["10", "5", "exento"]),
  preciosIncluyenIva: z.boolean(),
  redondeoGs: z.union([z.literal(1), z.literal(10), z.literal(100), z.literal(1000)]),
  validezDiasDefecto: z.number().int().positive(),
  condicionPagoDefecto: z.string().trim().min(1).max(120),
  entregaDefecto: z.string().trim().min(1).max(120),
  textoIntroDefecto: z.string().trim().max(2000).optional().or(z.literal("")),
  descuentoPrimerServicioPct: z.number().min(0).max(100),
});

export type OrganizacionInput = z.infer<typeof organizacionSchema>;
export type ConfiguracionInput = z.infer<typeof configuracionSchema>;
