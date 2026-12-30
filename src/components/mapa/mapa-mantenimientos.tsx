"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { HEX_COLOR_MANTENIMIENTO, type ColorMantenimiento } from "@/lib/calculo/mantenimiento";

// Asunción, Paraguay — centro por defecto si no hay marcadores todavía.
const CENTRO_DEFECTO: [number, number] = [-25.2637, -57.5759];

export interface MarcadorMantenimiento {
  id: string;
  lat: number;
  lng: number;
  color: ColorMantenimiento;
  clienteId: string;
  clienteNombre: string;
  equipoEtiqueta: string;
  ubicacionEtiqueta: string;
  proximoMantenimiento: string;
}

function construirIcono(color: ColorMantenimiento) {
  const hex = HEX_COLOR_MANTENIMIENTO[color];
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${hex};border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,.4)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

/** Ver el comentario equivalente en mapa-clientes.tsx: un ResizeObserver es más
 * robusto que una espera fija para que Leaflet recalcule su tamaño real,
 * tanto al montar (import dinámico) como al tocar Expandir/Achicar. */
function InvalidarAlRedimensionar() {
  const map = useMap();
  useEffect(() => {
    const contenedor = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(contenedor);
    const cuadro = requestAnimationFrame(() => map.invalidateSize());
    return () => {
      observer.disconnect();
      cancelAnimationFrame(cuadro);
    };
  }, [map]);
  return null;
}

export default function MapaMantenimientos({ marcadores, alto = 420 }: { marcadores: MarcadorMantenimiento[]; alto?: number }) {
  const centro: [number, number] = marcadores.length > 0 ? [marcadores[0].lat, marcadores[0].lng] : CENTRO_DEFECTO;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={centro}
        zoom={marcadores.length > 0 ? 11 : 7}
        style={{ height: alto, width: "100%", transition: "height 200ms ease" }}
      >
        <InvalidarAlRedimensionar />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {marcadores.map((m) => (
          <Marker key={m.id} position={[m.lat, m.lng]} icon={construirIcono(m.color)}>
            <Popup>
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-marino">{m.clienteNombre}</p>
                <p>{m.equipoEtiqueta}</p>
                <p className="text-xs text-texto-secundario">{m.ubicacionEtiqueta}</p>
                <p className="text-xs text-texto-secundario">Próx. mantenimiento: {m.proximoMantenimiento}</p>
                <Link href={`/clientes/${m.clienteId}`} className="text-xs font-medium text-marino underline">
                  Ver cliente
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
