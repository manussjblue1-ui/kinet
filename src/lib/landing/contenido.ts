/**
 * Contenido de la landing pública, centralizado para poder reemplazarlo
 * (textos, imágenes) sin tocar los componentes. Las fotos reales de KINET
 * (generadores, instalaciones, trabajos técnicos) todavía no están cargadas:
 * cada slot de imagen usa un marcador ilustrado (ver `marcador-imagen.tsx`)
 * con un `id` fijo — cuando haya fotos reales, se reemplaza acá por una
 * ruta de imagen sin tocar ningún componente de la landing.
 */

export type ServicioId = "mantenimiento" | "instalacion" | "ats" | "electrico";

export interface Servicio {
  id: ServicioId;
  titulo: string;
  descripcion: string;
  icono: string;
}

export const SERVICIOS: Servicio[] = [
  {
    id: "mantenimiento",
    titulo: "Mantenimiento de generadores",
    descripcion: "Revisiones preventivas y correctivas para que tu equipo esté siempre listo cuando lo necesites.",
    icono: "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z",
  },
  {
    id: "instalacion",
    titulo: "Instalación y puesta en marcha",
    descripcion: "Montaje completo de grupos electrógenos, desde la obra civil hasta la primera arrancada.",
    icono: "M12 2v4 M12 18v4 M4.9 4.9l2.8 2.8 M16.3 16.3l2.8 2.8 M2 12h4 M18 12h4 M4.9 19.1l2.8-2.8 M16.3 7.7l2.8-2.8",
  },
  {
    id: "ats",
    titulo: "Tableros de transferencia (ATS)",
    descripcion: "Conmutación automática entre la red y el generador, sin cortes perceptibles en tu operación.",
    icono: "M4 7h16 M4 7v10a2 2 0 0 0 2 2h4 M14 19h4a2 2 0 0 0 2-2V7 M9 12l3 3 5-5",
  },
  {
    id: "electrico",
    titulo: "Servicios eléctricos generales",
    descripcion: "Tableros, cableado y puesta a tierra, con el mismo estándar técnico en cada trabajo.",
    icono: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  },
];

export interface Beneficio {
  titulo: string;
  icono: string;
}

export const BENEFICIOS: Beneficio[] = [
  {
    titulo: "Continuidad operativa",
    icono: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  },
  {
    titulo: "Equipos confiables y seguros",
    icono: "M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6Z M9 12l2 2 4-4",
  },
  {
    titulo: "Atención técnica especializada",
    icono: "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z",
  },
  {
    titulo: "Soporte local",
    icono: "M12 21s-7-5.2-7-11a7 7 0 0 1 14 0c0 5.8-7 11-7 11Z M12 13a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  },
];

export interface AtributoConfianza {
  titulo: string;
  icono: string;
}

export const ATRIBUTOS_CONFIANZA: AtributoConfianza[] = [
  {
    titulo: "Experiencia en el sector",
    icono: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z",
  },
  {
    titulo: "Asesoramiento personalizado",
    icono: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z",
  },
  {
    titulo: "Marcas y equipos de calidad",
    icono: "M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6Z M9 12l2 2 4-4",
  },
  {
    titulo: "Soporte y acompañamiento",
    icono: "M17 20a4 4 0 0 0-10 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M19 20a3 3 0 0 0-2.3-3.9 M16.3 4.2a4 4 0 0 1 0 7.6",
  },
];

export interface PasoTrabajo {
  numero: number;
  titulo: string;
  descripcion: string;
}

export const PASOS_TRABAJO: PasoTrabajo[] = [
  { numero: 1, titulo: "Nos contactás", descripcion: "Nos contás qué necesitás por WhatsApp o por el formulario de presupuesto." },
  { numero: 2, titulo: "Te asesoramos", descripcion: "Evaluamos tu caso y te proponemos la solución técnica más adecuada." },
  { numero: 3, titulo: "Ejecutamos", descripcion: "Realizamos el trabajo con seguimiento técnico de principio a fin." },
];

export const TIPOS_SERVICIO_FORMULARIO: { id: ServicioId | "otro"; etiqueta: string }[] = [
  ...SERVICIOS.map((s) => ({ id: s.id, etiqueta: s.titulo })),
  { id: "otro", etiqueta: "Otro / no estoy seguro" },
];
