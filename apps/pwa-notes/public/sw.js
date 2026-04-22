const APP_SHELL_CACHE = "app-shell-v2";
const DYNAMIC_CACHE = "dynamic-content-v1";

const APP_SHELL_FILES = [
  "/",
  "/index.html",
  "/about.html",
  "/styles.css",
  "/app.js",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-256.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => ![APP_SHELL_CACHE, DYNAMIC_CACHE].includes(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, copy));
          return resp;
        })
        .catch(() => caches.match(request).then((r) => r || caches.match("/index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, copy));
          return resp;
        })
        .catch(() => cached);
    })
  );
});

self.addEventListener("push", (event) => {
  let data = { title: "Уведомление", body: "Есть обновление" };
  try {
    if (event.data) data = event.data.json();
  } catch {
    // ignore
  }

  const options = {
    body: data.body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: { reminderId: data.reminderId || null },
  };

  if (data.reminderId) {
    options.actions = [{ action: "snooze5", title: "Отложить на 5 минут" }];
  }

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const reminderId = event.notification?.data?.reminderId;
  if (event.action === "snooze5" && reminderId) {
    event.waitUntil(fetch(`/api/reminders/${reminderId}/snooze`, { method: "POST" }));
    return;
  }

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const c of clientList) {
        if ("focus" in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow("/");
      return null;
    })
  );
});
