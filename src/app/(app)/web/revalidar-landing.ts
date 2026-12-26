/** Mejor esfuerzo: si falla, el contenido igual se termina publicando solo al pasar la
 * hora de caché — no vale la pena mostrarle un error al admin por esto. */
export async function revalidarLanding(): Promise<void> {
  try {
    await fetch("/api/landing/revalidar", { method: "POST" });
  } catch {
    // ignorado a propósito
  }
}
