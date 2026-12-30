"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Asunción, Paraguay — centro por defecto si no hay marcadores todavía.
const CENTRO_DEFECTO: [number, number] = [-25.2637, -57.5759];

export type EstadoUbicacionCliente = "vencido" | "proximo" | "cercano" | "lejano" | "sin_fecha";

export const HEX_ESTADO_UBICACION: Record<EstadoUbicacionCliente, string> = {
  vencido: "#ef4444",
  proximo: "#f97316",
  cercano: "#eab308",
  lejano: "#22c55e",
  sin_fecha: "#94a3b8",
};

export const ETIQUETA_ESTADO_UBICACION: Record<EstadoUbicacionCliente, string> = {
  vencido: "Vencido",
  proximo: "Próximo (≤45 días)",
  cercano: "Cercano (≤90 días)",
  lejano: "Más adelante",
  sin_fecha: "Sin fecha / sin equipo",
};

export interface MarcadorUbicacionCliente {
  id: string;
  lat: number;
  lng: number;
  estado: EstadoUbicacionCliente;
  clienteId: string;
  clienteNombre: string;
  ubicacionEtiqueta: string;
  equiposEtiqueta: string;
}

function construirIcono(estado: EstadoUbicacionCliente) {
  const hex = HEX_ESTADO_UBICACION[estado];
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${hex};border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,.4)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

/** Leaflet mide su contenedor una sola vez al montar; si en ese instante el alto
 * real todavía no se asentó (típico al venir de un import dinámico) o cambia
 * después (botón Expandir/Achicar), el mapa queda con el tamaño viejo — se ve
 * recortado o con tiles grises hasta que algo fuerza un recálculo. Un
 * ResizeObserver reacciona a cualquier cambio real de tamaño del contenedor,
 * a diferencia de una espera fija adivinada (lo que había antes, 220ms, que
 * a veces no alcanzaba).
 */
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

/** Con un solo marcador, center+zoom de MapContainer ya alcanza. Con dos o más,
 * hay que ajustar el encuadre a todos — si no, quedan ubicaciones lejanas
 * (ej.: San Bernardino) fuera de la vista inicial aunque sí tengan marcador. */
function AjustarVistaATodos({ marcadores }: { marcadores: MarcadorUbicacionCliente[] }) {
  const map = useMap();
  useEffect(() => {
    if (marcadores.length < 2) return;
    const bounds = L.latLngBounds(marcadores.map((m) => [m.lat, m.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
  }, [marcadores, map]);
  return null;
}

export default function MapaClientes({ marcadores, alto = 420 }: { marcadores: MarcadorUbicacionCliente[]; alto?: number }) {
  const centro: [number, number] = marcadores.length > 0 ? [marcadores[0].lat, marcadores[0].lng] : CENTRO_DEFECTO;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={centro}
        zoom={marcadores.length > 0 ? 11 : 7}
        style={{ height: alto, width: "100%", transition: "height 200ms ease" }}
      >
        <InvalidarAlRedimensionar />
        <AjustarVistaATodos marcadores={marcadores} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {marcadores.map((m) => (
          <Marker key={m.id} position={[m.lat, m.lng]} icon={construirIcono(m.estado)}>
            <Popup>
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-marino">{m.clienteNombre}</p>
                <p className="text-xs text-texto-secundario">{m.ubicacionEtiqueta}</p>
                <p className="text-xs text-texto-secundario">{m.equiposEtiqueta}</p>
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
