const CACHE_SHELL = "kinet-shell-v2";
const CACHE_CATALOGO = "kinet-catalogo-v2";
const CACHES_VIGENTES = [CACHE_SHELL, CACHE_CATALOGO];

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => !CACHES_VIGENTES.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

function cacheFirst(evento, nombreCache) {
  evento.respondWith(
    caches.match(evento.request).then((cacheada) => {
      if (cacheada) return cacheada;
      return fetch(evento.request).then((respuesta) => {
        const copia = respuesta.clone();
        caches.open(nombreCache).then((cache) => cache.put(evento.request, copia));
        return respuesta;
      });
    }),
  );
}

function networkFirst(evento, nombreCache) {
  evento.respondWith(
    fetch(evento.request)
      .then((respuesta) => {
        const copia = respuesta.clone();
        caches.open(nombreCache).then((cache) => cache.put(evento.request, copia));
        return respuesta;
      })
      .catch(() => caches.match(evento.request).then((cacheada) => cacheada || caches.match("/admin"))),
  );
}

function staleWhileRevalidate(evento, nombreCache) {
  evento.respondWith(
    caches.open(nombreCache).then(async (cache) => {
      const cacheada = await cache.match(evento.request);
      const promesaRed = fetch(evento.request)
        .then((respuesta) => {
          cache.put(evento.request, respuesta.clone());
          return respuesta;
        })
        .catch(() => cacheada);
      return cacheada || promesaRed;
    }),
  );
}

self.addEventListener("fetch", (evento) => {
  if (evento.request.method !== "GET") return;

  const url = new URL(evento.request.url);

  if (evento.request.mode === "navigate") {
    networkFirst(evento, CACHE_SHELL);
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icons/")) {
      cacheFirst(evento, CACHE_SHELL);
    } else if (url.pathname === "/manifest.webmanifest") {
      // Nunca cache-first: a diferencia de /_next/static (con hash) o /icons/ (casi
      // estáticos), este archivo puede cambiar (start_url, nombre, íconos) y Chrome lo
      // usa para armar el acceso directo instalado — si queda una copia vieja cacheada,
      // el acceso directo abre la ruta antigua indefinidamente.
      networkFirst(evento, CACHE_SHELL);
    }
    return;
  }

  // Catálogo vía Supabase REST: se cachea para poder armar cotizaciones sin conexión.
  if (url.pathname.includes("/rest/v1/catalogo_items")) {
    staleWhileRevalidate(evento, CACHE_CATALOGO);
  }
});

self.addEventListener("push", (evento) => {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = {};
  }

  evento.waitUntil(
    self.registration.showNotification(datos.titulo || "KINET EAS", {
      body: datos.cuerpo || "",
      icon: "/icons/icon-512.png",
      badge: "/icons/icon-badge.png",
      vibrate: [200, 100, 200],
      silent: false,
      data: { url: datos.url || "/mantenimientos" },
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const url = evento.notification.data?.url || "/mantenimientos";
  evento.waitUntil(
    clients.matchAll({ type: "window" }).then((listaClientes) => {
      for (const cliente of listaClientes) {
        if (cliente.url.includes(url) && "focus" in cliente) return cliente.focus();
      }
      return clients.openWindow(url);
    }),
  );
});
