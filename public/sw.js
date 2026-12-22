// Shows Pip's daily reminder. It is installed only when someone turns reminders on, and it does nothing else: no
// saved pages, no requests of its own.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let m = {};
  try {
    m = e.data.json();
  } catch {
    /* an empty push still has to show something */
  }
  e.waitUntil(self.registration.showNotification(m.title || 'Pip here!', { body: m.body || 'Your next part is ready.', tag: m.tag || 'daily', icon: '/icon-192.png', badge: '/badge.png', data: { url: '/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
      const open = all.find((c) => new URL(c.url).origin === self.location.origin);
      return open ? open.focus() : self.clients.openWindow('/');
    }),
  );
});
