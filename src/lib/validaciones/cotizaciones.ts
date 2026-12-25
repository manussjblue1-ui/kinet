import { z } from "zod";
import { ivaTipo } from "./catalogo";

export const cotizacionItemSchema = z.object({
  id: z.string().uuid().optional(),
  catalogoItemId: z.string().uuid().optional(),
  orden: z.number().int().nonnegative().default(0),
  descripcion: z.string().trim().min(1, "La descripción es obligatoria").max(500),
  plazoEntrega: z.string().trim().max(120).optional().or(z.literal("")),
  cantidad: z.number().positive("La cantidad debe ser mayor a 0"),
  unidad: z.string().trim().min(1).max(20).default("u."),
  precioUnitGs: z.number().int("El precio debe ser un número entero de guaraníes").nonnegative(),
  ivaTipo,
  ocultoEnPdf: z.boolean().default(false),
});

export const cotizacionSchema = z.object({
  clienteId: z.string().uuid("Seleccioná un cliente"),
  ubicacionId: z.string().uuid().optional(),
  atencion: z.string().trim().max(200).optional().or(z.literal("")),
  textoIntro: z.string().trim().max(2000).optional().or(z.literal("")),
  descuentoPct: z.number().min(0).max(100).default(0),
  descuentoMotivo: z.string().trim().max(200).optional().or(z.literal("")),
  validezDias: z.number().int().positive().default(10),
  condicionPago: z.string().trim().min(1).max(120).default("Contado"),
  entrega: z.string().trim().min(1).max(120).default("A coordinar"),
  observaciones: z.array(z.string().trim().min(1)).default([]),
  items: z.array(cotizacionItemSchema).min(1, "Agregá al menos un ítem"),
});

export const cambioEstadoCotizacionSchema = z.object({
  estado: z.enum(["borrador", "enviada", "aceptada", "rechazada"]),
});

export type CotizacionItemInput = z.infer<typeof cotizacionItemSchema>;
export type CotizacionInput = z.infer<typeof cotizacionSchema>;
