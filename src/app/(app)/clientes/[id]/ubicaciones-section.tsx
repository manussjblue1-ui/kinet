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
  const [mostrarNuevaUbicacion, setMostrarNuevaUbicacion] = useState(false);

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-marino">Ubicaciones y equipos</h2>

      {ubicaciones.length > 0 && (
        <ul className="space-y-2">
          {ubicaciones.map((ubicacion) => (
            <li key={ubicacion.id} className="rounded-xl bg-white px-4 py-3 shadow-sm">
              {editandoId === ubicacion.id ? (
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
                  sinTarjeta
                  onListo={() => setEditandoId(null)}
                  onCancelar={() => setEditandoId(null)}
                />
              ) : (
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
                      aria-label="Editar ubicación"
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-marino hover:bg-slate-100"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                        <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>
                    {esAdmin && (
                      <BotonQuitarUbicacion ubicacionId={ubicacion.id} nombre={ubicacion.nombre || "esta ubicación"} />
                    )}
                  </div>
                </div>
              )}

              <EquiposSection
                ubicacionId={ubicacion.id}
                equipos={equipos.filter((e) => e.ubicacion_id === ubicacion.id)}
                esAdmin={esAdmin}
              />
            </li>
          ))}
        </ul>
      )}

      {mostrarNuevaUbicacion ? (
        <UbicacionForm
          clienteId={clienteId}
          onListo={() => setMostrarNuevaUbicacion(false)}
          onCancelar={() => setMostrarNuevaUbicacion(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setMostrarNuevaUbicacion(true)}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-marino/40 text-sm font-medium text-marino hover:bg-white"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M12 5v14 M5 12h14" />
          </svg>
          Agregar ubicación
        </button>
      )}
    </div>
  );
}
