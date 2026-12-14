self.addEventListener('push', event => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { data = {}; }
  const title = String(data.title || 'Assignment Hub');
  const path = String(data.url || '/');
  const url = path.startsWith('/') && !path.startsWith('//') ? path : '/';
  event.waitUntil(self.registration.showNotification(title, { body: String(data.body || ''), icon: '/favicon.ico', tag: `quiz:${title}:${url}`, data: { url } }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async windows => {
    const existing = windows.find(client => client.url.startsWith(self.location.origin));
    if (existing) { await existing.focus(); return existing.navigate(url); }
    return clients.openWindow(url);
  }));
});
