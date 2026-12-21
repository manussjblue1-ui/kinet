function base64UrlABytes(base64Url: string): Uint8Array {
  const relleno = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + relleno).replace(/-/g, "+").replace(/_/g, "/");
  const binario = atob(base64);
  return Uint8Array.from(binario, (c) => c.charCodeAt(0));
}

export function notificacionesSoportadas(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window;
}

/** Pide permiso, suscribe el service worker al Push API y guarda la suscripción en Supabase. */
export async function activarNotificaciones(
  supabase: ReturnType<typeof import("@/lib/supabase/client").createClient>,
): Promise<"activado" | "rechazado" | "error" | "requiere_produccion"> {
  if (!notificacionesSoportadas()) return "error";
  // En dev el service worker se desinstala a propósito (ver registrar-sw.tsx), así que
  // "serviceWorker.ready" nunca resuelve acá abajo y el botón quedaría colgado para siempre.
  if (process.env.NODE_ENV !== "production") return "requiere_produccion";

  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") return "rechazado";

  try {
    const registro = await navigator.serviceWorker.ready;
    const clavePublica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!clavePublica) return "error";

    const suscripcion = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlABytes(clavePublica) as BufferSource,
    });

    const json = suscripcion.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return "error";

    const { error } = await supabase.from("suscripciones_push").insert({
      endpoint: json.endpoint,
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    });
    if (error && !error.message.includes("duplicate")) return "error";

    return "activado";
  } catch {
    return "error";
  }
}
