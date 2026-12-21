"use client";

import { useEffect } from "react";

export function RegistrarServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      // En dev, Turbopack recompila los chunks de _next/static constantemente; un SW que los
      // cachee (como el nuestro, pensado para producción) sirve JS viejo y rompe la hidratación.
      // Nos auto-desinstalamos acá por si quedó uno registrado de una build anterior.
      navigator.serviceWorker.getRegistrations().then((registros) => {
        for (const registro of registros) registro.unregister();
      });
      if ("caches" in window) {
        caches.keys().then((nombres) => {
          for (const nombre of nombres) {
            if (nombre.startsWith("kinet-")) caches.delete(nombre);
          }
        });
      }
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // La PWA es una mejora progresiva: si falla el registro, la app sigue funcionando igual.
    });
  }, []);

  return null;
}
