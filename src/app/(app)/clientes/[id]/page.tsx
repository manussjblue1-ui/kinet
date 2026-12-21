import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { ClienteForm } from "../cliente-form";
import { UbicacionForm } from "./ubicacion-form";
import { BotonQuitarUbicacion } from "./boton-quitar-ubicacion";
import { EquiposSection } from "./equipos-section";
import { ServiciosSection } from "./servicios-section";
import type { FotoServicio } from "./fotos-servicio";
import { BotonVolver } from "@/components/boton-volver";

export default async function PaginaEditarCliente({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: cliente }, { data: ubicaciones }, perfil] = await Promise.all([
    supabase.from("clientes").select("nombre, ruc, telefono, correo, notas").eq("id", id).single(),
    supabase
      .from("ubicaciones")
      .select("id, nombre, direccion, ciudad, referencia, lat, lng")
      .eq("cliente_id", id)
      .order("creado_en"),
    obtenerPerfilActual(),
  ]);

  if (!cliente) notFound();

  const idsUbicacion = (ubicaciones ?? []).map((u) => u.id);

  const [{ data: equipos }, { data: servicios }, { data: categorias }] = await Promise.all([
    idsUbicacion.length > 0
      ? supabase
          .from("equipos")
          .select("id, ubicacion_id, marca, modelo, kva, numero_serie, fecha_instalacion, proximo_mantenimiento")
          .in("ubicacion_id", idsUbicacion)
          .eq("activo", true)
          .order("creado_en")
      : Promise.resolve({ data: [] }),
    supabase
      .from("servicios")
      .select("id, tipo, estado, fecha, descripcion, es_reclamo, equipo_id, ubicacion_id")
      .eq("cliente_id", id)
      .order("fecha", { ascending: false }),
    supabase.from("categorias_egreso").select("id, tipo, nombre").eq("activo", true).order("nombre"),
  ]);

  const idsServicio = (servicios ?? []).map((s) => s.id);
  const { data: archivos } =
    idsServicio.length > 0
      ? await supabase.from("archivos").select("id, servicio_id, path").in("servicio_id", idsServicio).order("creado_en")
      : { data: [] };

  const rutas = (archivos ?? []).map((a) => a.path);
  const { data: firmadas } = rutas.length > 0 ? await supabase.storage.from("servicios").createSignedUrls(rutas, 3600) : { data: [] };
  const mapaUrlPorRuta = new Map((firmadas ?? []).map((f) => [f.path, f.signedUrl]));

  const fotosPorServicio: Record<string, FotoServicio[]> = {};
  for (const archivo of archivos ?? []) {
    const url = mapaUrlPorRuta.get(archivo.path);
    if (!url) continue;
    (fotosPorServicio[archivo.servicio_id] ??= []).push({ id: archivo.id, path: archivo.path, url });
  }

  const esAdmin = perfil?.rol === "admin";

  const opcionesUbicacion = (ubicaciones ?? []).map((u) => ({
    id: u.id,
    etiqueta: u.nombre || u.direccion || "Ubicación",
  }));

  const opcionesEquipo = (equipos ?? []).map((e) => ({
    id: e.id,
    ubicacionId: e.ubicacion_id,
    etiqueta: [e.marca, e.modelo].filter(Boolean).join(" ") || "Equipo",
  }));

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4 md:p-6">
      <BotonVolver href="/clientes" />
      <div>
        <h1 className="mb-4 text-xl font-bold text-marino">{cliente.nombre}</h1>
        <ClienteForm
          idParaEditar={id}
          textoBoton="Guardar cambios"
          valores={{
            nombre: cliente.nombre,
            ruc: cliente.ruc ?? "",
            telefono: cliente.telefono ?? "",
            correo: cliente.correo ?? "",
            notas: cliente.notas ?? "",
          }}
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-marino">Ubicaciones y equipos</h2>

        {ubicaciones && ubicaciones.length > 0 && (
          <ul className="space-y-2">
            {ubicaciones.map((ubicacion) => (
              <li key={ubicacion.id} className="rounded-xl bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-marino">{ubicacion.nombre || "Ubicación"}</p>
                    <p className="truncate text-xs text-texto-secundario">
                      {[ubicacion.direccion, ubicacion.ciudad, ubicacion.referencia].filter(Boolean).join(" · ") ||
                        "Sin dirección"}
                    </p>
                    {ubicacion.lat != null && ubicacion.lng != null && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${ubicacion.lat}&mlon=${ubicacion.lng}#map=16/${ubicacion.lat}/${ubicacion.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-marino underline"
                      >
                        Ver en el mapa
                      </a>
                    )}
                  </div>
                  {esAdmin && (
                    <BotonQuitarUbicacion ubicacionId={ubicacion.id} nombre={ubicacion.nombre || "esta ubicación"} />
                  )}
                </div>

                <EquiposSection
                  ubicacionId={ubicacion.id}
                  equipos={(equipos ?? []).filter((e) => e.ubicacion_id === ubicacion.id)}
                  esAdmin={esAdmin}
                />
              </li>
            ))}
          </ul>
        )}

        <UbicacionForm clienteId={id} />
      </div>

      <ServiciosSection
        clienteId={id}
        organizacionId={perfil?.organizacionId ?? ""}
        ubicaciones={opcionesUbicacion}
        equipos={opcionesEquipo}
        servicios={servicios ?? []}
        categorias={categorias ?? []}
        fotosPorServicio={fotosPorServicio}
      />
    </div>
  );
}
