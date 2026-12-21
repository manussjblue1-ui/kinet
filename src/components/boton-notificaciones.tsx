"use client";

import { useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { activarNotificaciones, notificacionesSoportadas } from "@/lib/notificaciones/suscribir";

function sinSuscripcion() {
  return () => {};
}

function estadoNavegador() {
  return {
    soportado: notificacionesSoportadas(),
    yaActivado: typeof Notification !== "undefined" && Notification.permission === "granted",
  };
}

function estadoServidor() {
  return { soportado: false, yaActivado: false };
}

export function BotonNotificaciones() {
  const { soportado, yaActivado } = useSyncExternalStore(sinSuscripcion, estadoNavegador, estadoServidor);
  const [activadoAhora, setActivadoAhora] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  if (!soportado || yaActivado || activadoAhora) return null;

  async function manejarClick() {
    setCargando(true);
    setMensaje(null);
    const resultado = await activarNotificaciones(createClient());
    setCargando(false);

    if (resultado === "activado") {
      setActivadoAhora(true);
    } else if (resultado === "rechazado") {
      setMensaje("Bloqueaste los permisos de notificación");
    } else {
      setMensaje("No se pudo activar");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={manejarClick}
        disabled={cargando}
        className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-marino hover:bg-slate-100 disabled:opacity-60"
      >
        {cargando ? "Activando..." : "Activar avisos"}
      </button>
      {mensaje && <span className="hidden text-xs text-texto-secundario sm:inline">{mensaje}</span>}
    </div>
  );
}
