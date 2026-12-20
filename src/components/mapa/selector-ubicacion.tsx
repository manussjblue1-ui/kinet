"use client";

import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import type { LeafletEvent } from "leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Next.js intercepta los imports de imágenes y devuelve StaticImageData; Leaflet necesita las URLs.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x.src,
  iconUrl: markerIcon.src,
  shadowUrl: markerShadow.src,
});

// Asunción, Paraguay — centro por defecto cuando todavía no hay coordenadas cargadas.
const CENTRO_DEFECTO: [number, number] = [-25.2637, -57.5759];

interface SelectorUbicacionMapaProps {
  lat: number | null;
  lng: number | null;
  onCambiar: (lat: number, lng: number) => void;
}

function ManejadorClicks({ onCambiar }: { onCambiar: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(evento) {
      onCambiar(evento.latlng.lat, evento.latlng.lng);
    },
  });
  return null;
}

export default function SelectorUbicacionMapa({ lat, lng, onCambiar }: SelectorUbicacionMapaProps) {
  const tienePosicion = lat != null && lng != null;
  const centro: [number, number] = tienePosicion ? [lat, lng] : CENTRO_DEFECTO;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <MapContainer center={centro} zoom={tienePosicion ? 15 : 12} style={{ height: 260, width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ManejadorClicks onCambiar={onCambiar} />
        {tienePosicion && (
          <Marker
            position={[lat, lng]}
            draggable
            eventHandlers={{
              dragend: (evento: LeafletEvent) => {
                const posicion = (evento.target as L.Marker).getLatLng();
                onCambiar(posicion.lat, posicion.lng);
              },
            }}
          />
        )}
      </MapContainer>
      <p className="bg-slate-50 px-3 py-1.5 text-xs text-texto-secundario">
        Tocá el mapa para marcar la ubicación, o arrastrá el pin para ajustarla.
      </p>
    </div>
  );
}
