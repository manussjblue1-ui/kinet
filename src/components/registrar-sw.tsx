"use client";

import { useEffect } from "react";

export function RegistrarServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // La PWA es una mejora progresiva: si falla el registro, la app sigue funcionando igual.
      });
    }
  }, []);

  return null;
}
