import type { AtributoLanding, BeneficioLanding, PasoLanding, ServicioLanding } from "@/lib/supabase/types";

export interface ContactoEmpresa {
  nombre: string;
  telefono: string;
  correo: string;
  direccion: string | null;
}

export interface ContenidoLanding {
  heroEtiqueta: string;
  heroTituloLinea1: string;
  heroTituloLinea2: string;
  heroDescripcion: string;
  heroImagenUrl: string | null;
  servicios: (ServicioLanding & { imagenUrl: string | null })[];
  beneficios: BeneficioLanding[];
  atributosConfianza: AtributoLanding[];
  comoTrabajamosImagenUrl: string | null;
  pasosTrabajo: PasoLanding[];
  proyectosDescripcion: string;
  proyectosImagenesUrls: (string | null)[];
}
