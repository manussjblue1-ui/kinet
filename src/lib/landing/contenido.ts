/**
 * Lo que NO se edita desde el panel "Web" del dashboard: elegir un ícono es una decisión
 * de diseño, no texto, así que queda fijo acá por índice/id. El texto, las descripciones y
 * las imágenes sí son editables — viven en la tabla `landing_contenido` (ver
 * supabase/migrations/0011_landing_contenido.sql) y se cargan en src/app/page.tsx.
 */

export type ServicioId = "mantenimiento" | "instalacion" | "ats" | "electrico";

export const ORDEN_SERVICIOS: ServicioId[] = ["mantenimiento", "instalacion", "ats", "electrico"];

export const ICONOS_SERVICIO: Record<ServicioId, string> = {
  mantenimiento: "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z",
  instalacion:
    "M12 2v4 M12 18v4 M4.9 4.9l2.8 2.8 M16.3 16.3l2.8 2.8 M2 12h4 M18 12h4 M4.9 19.1l2.8-2.8 M16.3 7.7l2.8-2.8",
  ats: "M4 7h16 M4 7v10a2 2 0 0 0 2 2h4 M14 19h4a2 2 0 0 0 2-2V7 M9 12l3 3 5-5",
  electrico: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
};

/** Por índice (0-3), en el mismo orden en que se guardan los 4 beneficios. */
export const ICONOS_BENEFICIO = [
  "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  "M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6Z M9 12l2 2 4-4",
  "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z",
  "M12 21s-7-5.2-7-11a7 7 0 0 1 14 0c0 5.8-7 11-7 11Z M12 13a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
];

/** Por índice (0-3), en el mismo orden en que se guardan los 4 atributos de confianza. */
export const ICONOS_ATRIBUTO_CONFIANZA = [
  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z",
  "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z",
  "M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6Z M9 12l2 2 4-4",
  "M17 20a4 4 0 0 0-10 0 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M19 20a3 3 0 0 0-2.3-3.9 M16.3 4.2a4 4 0 0 1 0 7.6",
];

export const ICONOS_PROYECTOS = [
  "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  "M4 7h16 M4 7v10a2 2 0 0 0 2 2h4 M14 19h4a2 2 0 0 0 2-2V7 M9 12l3 3 5-5",
  "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z",
];

export const ICONO_COMO_TRABAJAMOS =
  "M14.7 6.3a4 4 0 0 1-5.6 5.6l-6.1 6.1a2 2 0 0 0 2.8 2.8l6.1-6.1a4 4 0 0 1 5.6-5.6l-2.8 2.8-2-2 2.8-2.8Z";

export const ICONO_HERO = "M13 2 4 14h6l-1 8 9-12h-6l1-8Z";
