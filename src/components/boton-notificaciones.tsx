"use client";

import { useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { activarNotificaciones, notificacionesSoportadas } from "@/lib/notificaciones/suscribir";

function sinSuscripcion() {
  return () => {};
}

// useSyncExternalStore exige la misma referencia entre llamadas si nada cambió;
// devolver un objeto nuevo cada vez (aunque con los mismos valores) dispara un loop.
let cacheNavegador: { soportado: boolean; permiso: NotificationPermission | null } | null = null;
function estadoNavegador() {
  if (!cacheNavegador) {
    cacheNavegador = {
      soportado: notificacionesSoportadas(),
      permiso: typeof Notification !== "undefined" ? Notification.permission : null,
    };
  }
  return cacheNavegador;
}

const ESTADO_SERVIDOR = { soportado: false, permiso: null as NotificationPermission | null };
function estadoServidor() {
  return ESTADO_SERVIDOR;
}

/** Ícono de campana siempre visible: muestra con claridad si los avisos están activados,
 * pendientes de autorizar o bloqueados por el navegador — antes el botón desaparecía al
 * activarse y no quedaba ningún indicador de estado. */
export function BotonNotificaciones() {
  const { soportado, permiso } = useSyncExternalStore(sinSuscripcion, estadoNavegador, estadoServidor);
  const [permisoLocal, setPermisoLocal] = useState<NotificationPermission | null>(null);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  if (!soportado) return null;

  const permisoActual = permisoLocal ?? permiso;
  const activado = permisoActual === "granted";
  const bloqueado = permisoActual === "denied";

  async function manejarClick() {
    if (activado) {
      setMensaje("Ya tenés los avisos activados");
      window.setTimeout(() => setMensaje(null), 2500);
      return;
    }
    if (bloqueado) {
      setMensaje("Están bloqueados en el navegador — revisá los permisos del sitio");
      window.setTimeout(() => setMensaje(null), 3500);
      return;
    }

    setCargando(true);
    setMensaje(null);
    const resultado = await activarNotificaciones(createClient());
    setCargando(false);

    if (resultado === "activado") {
      setPermisoLocal("granted");
    } else if (resultado === "rechazado") {
      setPermisoLocal("denied");
      setMensaje("Bloqueaste los permisos de notificación");
    } else if (resultado === "requiere_produccion") {
      setMensaje("Esto solo funciona en la versión publicada, no en desarrollo");
    } else {
      setMensaje("No se pudo activar");
    }
  }

  const etiqueta = activado
    ? "Notificaciones activadas"
    : bloqueado
      ? "Notificaciones bloqueadas por el navegador"
      : "Activar notificaciones de mantenimiento";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={manejarClick}
        disabled={cargando}
        aria-label={etiqueta}
        title={etiqueta}
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition disabled:opacity-60 ${
          activado ? "text-exito" : "text-marino hover:bg-slate-100"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill={activado ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {!activado && (
          <span
            className={`absolute right-2 top-2 h-2 w-2 rounded-full ${bloqueado ? "bg-texto-secundario" : "bg-amarillo"}`}
            aria-hidden="true"
          />
        )}
      </button>

      {mensaje && (
        <span
          role="status"
          className="absolute right-0 top-full z-20 mt-1 w-max max-w-[220px] rounded-lg bg-marino px-3 py-1.5 text-xs text-white shadow-lg"
        >
          {mensaje}
        </span>
      )}
    </div>
  );
}
