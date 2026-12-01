'use strict';

/* =========================================================
   Pulso Service Worker (sw.js)
   Escuta eventos `push` reais em segundo plano (Web Push API / VAPID)
   e exibe a notificação nativa do sistema operacional mesmo com
   o aplicativo ou navegador totalmente fechado.
   ========================================================= */

const DEFAULT_ICON = 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png';

const HYDRATION_FALLBACK_MESSAGES = [
  'Hora de beber água! Um copo agora mantém sua energia e foco lá em cima.',
  'Pausa rápida para se hidratar. Seu corpo e seus treinos agradecem!',
  'Lembrete de hidratação: beba 250 ml de água agora e fique perto da sua meta.',
  'Mantenha o ritmo! Beba um copo de água e registre no app.',
];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

function buildNotificationOptions(payload) {
  return {
    body: payload.body,
    tag: payload.tag || 'pulso-water-reminder',
    renotify: true,
    requireInteraction: payload.requireInteraction !== false,
    vibrate: [200, 100, 200],
    timestamp: payload.timestamp || Date.now(),
    icon: payload.icon || DEFAULT_ICON,
    badge: payload.badge || DEFAULT_ICON,
    data: {
      url: payload.url || './index.html#/app/nutricao',
      type: payload.type || 'water',
    },
    actions: payload.actions || [
      { action: 'open', title: 'Registrar água' },
    ],
  };
}

self.addEventListener('push', event => {
  const randomMsg = HYDRATION_FALLBACK_MESSAGES[Math.floor(Math.random() * HYDRATION_FALLBACK_MESSAGES.length)];

  let payload = {
    title: 'Hora de beber água',
    body: randomMsg,
    tag: 'pulso-water-reminder',
    url: './index.html#/app/nutricao',
    icon: DEFAULT_ICON,
    badge: DEFAULT_ICON,
    actions: [
      { action: 'open', title: 'Registrar água' },
    ],
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch (e) {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const options = buildNotificationOptions(payload);
  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || './index.html#/app/nutricao';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
