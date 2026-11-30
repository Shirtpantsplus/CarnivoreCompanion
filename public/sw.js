self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data?.json() || {}; } catch { data = { body: event.data?.text() || 'See the latest Carnivore Companion event details.' }; }
  event.waitUntil(self.registration.showNotification(data.title || 'Carnivore Companion Event', {
    body: data.body || 'A new event has been posted.',
    icon: '/icon.svg',
    tag: data.tag || 'carnivore-companion-event',
    data: { url: data.url || '/?tab=events' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destination = new URL(event.notification.data?.url || '/?tab=events', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    const openClient = clients.find((client) => client.url.startsWith(self.location.origin));
    if (openClient) return openClient.navigate(destination).then(() => openClient.focus());
    return self.clients.openWindow(destination);
  }));
});
