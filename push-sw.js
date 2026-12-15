self.addEventListener('push', function (e) {
  var data = {};
  try { data = e.data.json(); } catch (err) { data = { title: 'بطاطس', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(data.title || 'بطاطس | حكايات', { body: data.body || '', data: { url: data.url || '/' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.openWindow(url));
});
