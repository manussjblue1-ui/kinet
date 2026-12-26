import type { Metadata } from "next";
import { createPublicClient } from "@/lib/supabase/publico";
import { createAdminClient } from "@/lib/supabase/admin";
import { LandingPage } from "./_landing/landing-page";
import { ORDEN_SERVICIOS } from "@/lib/landing/contenido";
import type { ContenidoLanding } from "./_landing/tipos";

// Página estática por defecto (rápida); se revalida cada hora para que un cambio de
// contenido desde el panel "Web" o de teléfono/correo en Configuración no quede
// obsoleto hasta el próximo deploy.
export const revalidate = 3600;

const DESCRIPCION =
  "Soluciones técnicas en generadores, transferencias automáticas y sistemas eléctricos, con soporte especializado y atención personalizada.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "KINET EAS — Generadores, transferencias y mantenimiento",
  description: DESCRIPCION,
  openGraph: {
    title: "KINET EAS — Tu energía siempre operativa",
    description: DESCRIPCION,
    images: ["/icons/logo-completo.jpg"],
    locale: "es_PY",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "KINET EAS — Tu energía siempre operativa",
    description: DESCRIPCION,
  },
};

export default async function PaginaInicio() {
  const supabase = createPublicClient();

  function urlPublica(path: string | null): string | null {
    if (!path) return null;
    return supabase.storage.from("landing").getPublicUrl(path).data.publicUrl;
  }

  const { data: fila } = await supabase.from("landing_contenido").select("*").limit(1).maybeSingle();

  // Sin fila todavía (no debería pasar, la migración siembra una por organización):
  // se arma contenido vacío en vez de romper la página.
  const serviciosOrdenados = ORDEN_SERVICIOS.map((id) => {
    const encontrado = fila?.servicios.find((s) => s.id === id);
    return {
      id,
      titulo: encontrado?.titulo ?? id,
      descripcion: encontrado?.descripcion ?? "",
      imagenUrl: null as string | null,
    };
  });
  if (fila) {
    for (const servicio of serviciosOrdenados) {
      const original = fila.servicios.find((s) => s.id === servicio.id);
      servicio.imagenUrl = urlPublica(original?.imagen_path ?? null);
    }
  }

  const contenido: ContenidoLanding = {
    heroEtiqueta: fila?.hero_etiqueta ?? "Generadores · Transferencias · Mantenimiento",
    heroTituloLinea1: fila?.hero_titulo_linea1 ?? "Tu energía",
    heroTituloLinea2: fila?.hero_titulo_linea2 ?? "siempre operativa",
    heroDescripcion: fila?.hero_descripcion ?? DESCRIPCION,
    heroImagenUrl: urlPublica(fila?.hero_imagen_path ?? null),
    servicios: serviciosOrdenados,
    beneficios: fila?.beneficios?.length
      ? fila.beneficios
      : [{ titulo: "Continuidad operativa" }, { titulo: "Equipos confiables y seguros" }, { titulo: "Atención técnica especializada" }, { titulo: "Soporte local" }],
    atributosConfianza: fila?.atributos_confianza?.length
      ? fila.atributos_confianza
      : [{ titulo: "Experiencia en el sector" }, { titulo: "Asesoramiento personalizado" }, { titulo: "Marcas y equipos de calidad" }, { titulo: "Soporte y acompañamiento" }],
    comoTrabajamosImagenUrl: urlPublica(fila?.como_trabajamos_imagen_path ?? null),
    pasosTrabajo: fila?.pasos_trabajo?.length
      ? fila.pasos_trabajo
      : [
          { titulo: "Nos contactás", descripcion: "Nos contás qué necesitás por WhatsApp o por el formulario de presupuesto." },
          { titulo: "Te asesoramos", descripcion: "Evaluamos tu caso y te proponemos la solución técnica más adecuada." },
          { titulo: "Ejecutamos", descripcion: "Realizamos el trabajo con seguimiento técnico de principio a fin." },
        ],
    proyectosDescripcion:
      fila?.proyectos_descripcion ??
      "Estamos reuniendo el registro fotográfico de nuestros trabajos realizados para mostrártelo acá. Mientras tanto, contactanos directamente y te compartimos referencias de instalaciones similares a la tuya.",
    proyectosImagenesUrls: [0, 1, 2].map((indice) => urlPublica(fila?.proyectos_imagenes?.[indice] ?? null)),
  };

  // Datos de contacto reales: se leen con el cliente de servicio (server-only, bypassa RLS)
  // en vez de abrirle a `organizaciones` una política de lectura anónima nueva.
  const admin = createAdminClient();
  const { data: organizacion } = await admin.from("organizaciones").select("nombre, telefono, correo, direccion").limit(1).maybeSingle();

  const contacto = {
    nombre: organizacion?.nombre ?? "KINET EAS",
    telefono: organizacion?.telefono ?? "",
    correo: organizacion?.correo ?? "",
    direccion: organizacion?.direccion ?? null,
  };

  return <LandingPage contenido={contenido} contacto={contacto} />;
}
