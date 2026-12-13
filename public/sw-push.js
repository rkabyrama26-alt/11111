/* Push Notification handler imported into Workbox Service Worker */
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data = {
    title: 'أرقامي — وصل رمز تفعيل جديد',
    body: 'اضغط لفتح صندوق الرسائل ونسخ الرمز',
    otpCode: null,
    numberId: null,
  };

  try {
    const parsed = event.data.json();
    data = { ...data, ...parsed };
  } catch {
    data.body = event.data.text();
  }

  const options = {
    body: data.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: data.numberId ? `sms-${data.numberId}` : 'sms-alert',
    renotify: true,
    vibrate: [180, 80, 180],
    data: {
      url: '/',
      numberId: data.numberId,
      otpCode: data.otpCode,
    },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
