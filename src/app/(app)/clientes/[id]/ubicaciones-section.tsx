"use client";

import { useState } from "react";
import { BotonQuitarUbicacion } from "./boton-quitar-ubicacion";
import { UbicacionForm } from "./ubicacion-form";
import { EquiposSection, type EquipoFila } from "./equipos-section";

export interface UbicacionFila {
  id: string;
  nombre: string | null;
  direccion: string | null;
  ciudad: string | null;
  referencia: string | null;
  lat: number | null;
  lng: number | null;
}

export type EquipoFilaConUbicacion = EquipoFila & { ubicacion_id: string };

export function UbicacionesSection({
  clienteId,
  ubicaciones,
  equipos,
  esAdmin,
}: {
  clienteId: string;
  ubicaciones: UbicacionFila[];
  equipos: EquipoFilaConUbicacion[];
  esAdmin: boolean;
}) {
  const [editandoId, setEditandoId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-marino">Ubicaciones y equipos</h2>

      {ubicaciones.length > 0 && (
        <ul className="space-y-2">
          {ubicaciones.map((ubicacion) =>
            editandoId === ubicacion.id ? (
              <li key={ubicacion.id}>
                <UbicacionForm
                  clienteId={clienteId}
                  ubicacionId={ubicacion.id}
                  valores={{
                    nombre: ubicacion.nombre ?? "",
                    direccion: ubicacion.direccion ?? "",
                    ciudad: ubicacion.ciudad ?? "",
                    referencia: ubicacion.referencia ?? "",
                    lat: ubicacion.lat,
                    lng: ubicacion.lng,
                  }}
                  onListo={() => setEditandoId(null)}
                  onCancelar={() => setEditandoId(null)}
                />
              </li>
            ) : (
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
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditandoId(ubicacion.id)}
                      className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-marino hover:bg-slate-100"
                    >
                      Editar
                    </button>
                    {esAdmin && (
                      <BotonQuitarUbicacion ubicacionId={ubicacion.id} nombre={ubicacion.nombre || "esta ubicación"} />
                    )}
                  </div>
                </div>

                <EquiposSection
                  ubicacionId={ubicacion.id}
                  equipos={equipos.filter((e) => e.ubicacion_id === ubicacion.id)}
                  esAdmin={esAdmin}
                />
              </li>
            ),
          )}
        </ul>
      )}

      <UbicacionForm clienteId={clienteId} />
    </div>
  );
}
