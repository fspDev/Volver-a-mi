importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBjIXaYnPXP31wtux4IgzetvJrUA2RSSus",
  authDomain: "astral-charter-444910-u9.firebaseapp.com",
  projectId: "astral-charter-444910-u9",
  storageBucket: "astral-charter-444910-u9.firebasestorage.app",
  messagingSenderId: "1031727346698",
  appId: "1:1031727346698:web:d4c402b7900a67fdf69bf3"
});

const messaging = firebase.messaging();

// Mensajes recibidos cuando la app está en background o cerrada
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Volver a Mí';
  const body = payload.notification?.body || 'Tenés una nueva actualización en tu refugio.';

  self.registration.showNotification(title, {
    body,
    icon: '/Volver-a-mi/flower-icon.png',
    badge: '/Volver-a-mi/flower-icon.png',
    vibrate: [100, 50, 100],
    data: { url: '/Volver-a-mi/' }
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      const existing = windowClients.find(c => c.url.includes(url));
      if (existing) return existing.focus();
      return clients.openWindow(url);
    })
  );
});
