"use client";

import dynamic from "next/dynamic";
import type { MarcadorMantenimiento } from "@/components/mapa/mapa-mantenimientos";

const MapaMantenimientos = dynamic(() => import("@/components/mapa/mapa-mantenimientos"), {
  ssr: false,
  loading: () => <div className="h-[420px] w-full animate-pulse rounded-xl bg-slate-100" />,
});

export function MapaMantenimientosCliente({ marcadores }: { marcadores: MarcadorMantenimiento[] }) {
  return <MapaMantenimientos marcadores={marcadores} />;
}
