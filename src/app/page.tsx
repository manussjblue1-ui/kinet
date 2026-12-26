import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { LandingPage } from "./_landing/landing-page";

// Página estática por defecto (rápida); se revalida cada hora para que un
// cambio de teléfono/correo en Configuración no quede obsoleto hasta el
// próximo deploy.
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
  // Página pública: se lee con el cliente de servicio (server-only, bypassa RLS)
  // en vez de pedirle a `organizaciones` una política de lectura anónima nueva.
  const supabase = createAdminClient();
  const { data: organizacion } = await supabase
    .from("organizaciones")
    .select("nombre, telefono, correo, direccion")
    .limit(1)
    .maybeSingle();

  const contacto = {
    nombre: organizacion?.nombre ?? "KINET EAS",
    telefono: organizacion?.telefono ?? "",
    correo: organizacion?.correo ?? "",
    direccion: organizacion?.direccion ?? null,
  };

  return <LandingPage contacto={contacto} />;
}
