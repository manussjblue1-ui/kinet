import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";
import { HeroForm } from "./hero-form";
import { ServiciosForm } from "./servicios-form";
import { BeneficiosForm } from "./beneficios-form";
import { AtributosForm } from "./atributos-form";
import { ComoTrabajamosForm } from "./como-trabajamos-form";
import { ProyectosForm } from "./proyectos-form";

export default async function PaginaWeb() {
  const perfil = await obtenerPerfilActual();
  if (perfil?.rol !== "admin") redirect("/cotizaciones");

  const supabase = await createClient();
  const { data: fila } = await supabase
    .from("landing_contenido")
    .select("*")
    .eq("organizacion_id", perfil.organizacionId)
    .single();

  if (!fila) redirect("/cotizaciones");

  function urlPublica(path: string | null | undefined): string | null {
    if (!path) return null;
    return supabase.storage.from("landing").getPublicUrl(path).data.publicUrl;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
      <BannerTitulo
        icono={
          <Icono>
            <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
          </Icono>
        }
      >
        Web
      </BannerTitulo>
      <p className="text-sm text-texto-secundario">
        Textos e imágenes de la landing pública (la página que ve cualquier visitante en la raíz del sitio). Cada
        sección se guarda por separado; los cambios se publican al instante.
      </p>

      <HeroForm fila={fila} urlActual={urlPublica(fila.hero_imagen_path)} />
      <ServiciosForm fila={fila} urlsActuales={fila.servicios.map((s) => urlPublica(s.imagen_path))} />
      <BeneficiosForm fila={fila} />
      <AtributosForm fila={fila} />
      <ComoTrabajamosForm fila={fila} urlActual={urlPublica(fila.como_trabajamos_imagen_path)} />
      <ProyectosForm fila={fila} urlsActuales={[0, 1, 2].map((i) => urlPublica(fila.proyectos_imagenes[i]))} />
    </div>
  );
}
