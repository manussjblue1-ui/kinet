import * as webpush from "web-push";

export interface SuscripcionPush {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface MensajePush {
  titulo: string;
  cuerpo: string;
  url?: string;
}

let vapidConfigurado = false;

function asegurarVapid() {
  if (vapidConfigurado) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  vapidConfigurado = true;
}

/**
 * Manda un push a una suscripción. Devuelve "expirada" si el navegador ya no
 * existe (410/404 — hay que borrar esa fila de suscripciones_push) o
 * "error" para cualquier otra falla, sin cortar el envío al resto.
 */
export async function enviarPush(
  suscripcion: SuscripcionPush,
  mensaje: MensajePush,
): Promise<"enviado" | "expirada" | "error"> {
  asegurarVapid();
  try {
    await webpush.sendNotification(
      {
        endpoint: suscripcion.endpoint,
        keys: { p256dh: suscripcion.p256dh, auth: suscripcion.auth },
      },
      JSON.stringify(mensaje),
    );
    return "enviado";
  } catch (error) {
    const codigo = (error as { statusCode?: number }).statusCode;
    if (codigo === 404 || codigo === 410) return "expirada";
    return "error";
  }
}
