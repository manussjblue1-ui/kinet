import { z } from "zod";

export const solicitudPresupuestoSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresá tu nombre completo").max(120),
  telefono: z.string().trim().min(6, "Ingresá un teléfono o WhatsApp válido").max(30),
  empresa: z.string().trim().max(120).optional().or(z.literal("")),
  tipoServicio: z.string().trim().min(1, "Elegí el tipo de servicio"),
  detalle: z.string().trim().min(10, "Contanos un poco más sobre lo que necesitás").max(1000),
});

export type SolicitudPresupuestoInput = z.infer<typeof solicitudPresupuestoSchema>;

/** Normaliza un teléfono paraguayo local (09xxxxxxxx) al formato internacional que espera wa.me. */
export function normalizarTelefonoParaWhatsApp(telefono: string): string {
  const soloDigitos = telefono.replace(/\D/g, "");
  if (soloDigitos.startsWith("595")) return soloDigitos;
  if (soloDigitos.startsWith("0")) return `595${soloDigitos.slice(1)}`;
  return `595${soloDigitos}`;
}

export function construirEnlaceWhatsApp(telefonoEmpresa: string, mensaje: string): string {
  const numero = normalizarTelefonoParaWhatsApp(telefonoEmpresa);
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function construirMensajeSolicitud(datos: SolicitudPresupuestoInput, etiquetaServicio: string): string {
  const lineas = [
    "Hola KINET EAS, quiero solicitar un presupuesto:",
    "",
    `Nombre: ${datos.nombre}`,
    `Teléfono: ${datos.telefono}`,
    datos.empresa ? `Empresa: ${datos.empresa}` : null,
    `Servicio: ${etiquetaServicio}`,
    `Detalle: ${datos.detalle}`,
  ].filter((linea): linea is string => linea !== null);
  return lineas.join("\n");
}
