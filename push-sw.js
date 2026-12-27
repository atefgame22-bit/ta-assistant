self.addEventListener('push', function (e) {
  var data = {};
  try { data = e.data.json(); } catch (err) { data = { title: 'بطاطس', body: e.data ? e.data.text() : '' }; }
  var opts = { body: data.body || '', data: { url: data.url || '/' } };
  if (data.call) {
    // Amelia ringing Teva: feel like an incoming call, tap opens answer screen.
    opts.vibrate = [400, 200, 400, 200, 400, 200, 400];
    opts.requireInteraction = true;
    opts.renotify = true;
    opts.tag = 'amelia-call';
    opts.actions = [{ action: 'answer', title: '📞 رد' }, { action: 'decline', title: 'رفض' }];
  }
  e.waitUntil(self.registration.showNotification(data.title || 'بطاطس | حكايات', opts));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  if (e.action === 'decline') return;
  var url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf('/amelia.html') !== -1 && 'focus' in list[i]) {
        list[i].navigate(url);
        return list[i].focus();
      }
    }
    return clients.openWindow(url);
  }));
});
