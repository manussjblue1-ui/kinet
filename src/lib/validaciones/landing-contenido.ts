import { z } from "zod";

export const heroContenidoSchema = z.object({
  heroEtiqueta: z.string().trim().min(1, "Obligatorio").max(120),
  heroTituloLinea1: z.string().trim().min(1, "Obligatorio").max(60),
  heroTituloLinea2: z.string().trim().min(1, "Obligatorio").max(60),
  heroDescripcion: z.string().trim().min(1, "Obligatorio").max(400),
});
export type HeroContenidoInput = z.infer<typeof heroContenidoSchema>;

const textoCortoRequerido = z.string().trim().min(1, "Obligatorio").max(120);
const textoLargoRequerido = z.string().trim().min(1, "Obligatorio").max(300);

export const servicioContenidoSchema = z.object({
  titulo: textoCortoRequerido,
  descripcion: textoLargoRequerido,
});
export const serviciosContenidoSchema = z.array(servicioContenidoSchema).length(4);

export const tituloUnicoSchema = z.object({ titulo: textoCortoRequerido });
export const beneficiosContenidoSchema = z.array(tituloUnicoSchema).length(4);
export const atributosContenidoSchema = z.array(tituloUnicoSchema).length(4);

export const pasoContenidoSchema = z.object({
  titulo: textoCortoRequerido,
  descripcion: textoLargoRequerido,
});
export const pasosContenidoSchema = z.array(pasoContenidoSchema).length(3);

export const proyectosContenidoSchema = z.object({
  proyectosDescripcion: z.string().trim().min(1, "Obligatorio").max(400),
});
export type ProyectosContenidoInput = z.infer<typeof proyectosContenidoSchema>;
