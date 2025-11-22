// Service Worker for Push Notifications
self.addEventListener("push", (event) => {
  const data = event.data?.json() || {};
  
  const title = data.title || "ImobiZap";
  const options = {
    body: data.body || "Nova notificação",
    icon: "/favicon.png",
    badge: "/favicon.png",
    tag: "imobizap-alert",
    data: { url: data.url },
    requireInteraction: true,
    vibrate: [200, 100, 200],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  
  if (event.notification.data?.url) {
    event.waitUntil(
      clients.openWindow(event.notification.data.url)
    );
  }
});

// Handle service worker installation
self.addEventListener("install", (event) => {
  console.log("Service Worker installed");
  self.skipWaiting();
});

// Handle service worker activation
self.addEventListener("activate", (event) => {
  console.log("Service Worker activated");
  event.waitUntil(clients.claim());
});
