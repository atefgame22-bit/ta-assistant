const V = "ta-20261230-1449";
const STATIC = ["/icon-192.png","/icon-512.png","/manifest.json","/ta-pro.js","/ta-pro9.js","/ta-pro10.js","/ta-pro11.js","/ta-pro12.js","/ta-pro13.js","/ta-pro14.js","/ta-pro15.js","/ta-pro16.js","/ta-pro17.js","/ta-pro18.js","/ta-pro19.js","/ta-pro20.js","/ta-pro21.js","/ta-pro22.js","/ta-pro23.js","/ta-pro24.js","/ta-pro25.js","/ta-pro26.js","/ta-pro27.js","/ta-pro28.js","/ta-pro29.js","/ta-pro30.js","/ta-pro31.js","/ta-pro32.js","/ta-pro33.js","/ta-pro34.js","/ta-pro35.js","/ta-pro36.js","/ta-pro37.js","/ta-pro38.js","/ta-pro39.js","/ta-pro40.js","/ta-pro41.js","/ta-pro42.js","/ta-pro43.js","/ta-pro44.js","/ta-pro45.js","/ta-pro46.js","/ta-pro47.js","/ta-pro48.js","/ta-pro49.js","/ta-pro50.js","/ta-pro51.js","/ta-pro52.js","/ta-pro53.js","/ta-pro54.js","/ta-pro55.js","/ta-pro56.js","/ta-pro57.js","/ta-pro58.js","/ta-pro59.js","/ta-pro60.js","/ta-pro61.js","/ta-pro62.js","/ta-pro63.js","/ta-pro64.js","/ta-pro65.js","/ta-pro66.js","/ta-pro67.js","/ta-pro68.js","/ta-pro69.js","/ta-pro70.js","/ta-pro71.js","/ta-pro72.js","/ta-pro73.js","/ta-pro74.js","/ta-pro75.js","/ta-pro76.js","/ta-pro77.js","/ta-pro78.js","/ta-pro79.js","/ta-pro80.js","/ta-pro81.js","/ta-pro82.js","/ta-pro83.js","/ta-pro84.js","/ta-pro85.js","/ta-pro86.js","/ta-pro87.js","/ta-pro88.js","/ta-pro89.js","/ta-pro90.js","/ta-pro91.js","/ta-pro92.js","/ta-pro93.js","/ta-pro94.js","/ta-pro95.js","/ta-pro96.js","/ta-pro97.js","/ta-pro98.js","/ta-pro99.js","/ta-pro100.js","/ta-pro101.js","/ta-pro102.js","/ta-pro103.js","/ta-pro104.js","/ta-pro105.js","/ta-pro106.js","/ta-pro107.js","/ta-pro108.js","/ta-pro109.js","/ta-pro110.js","/ta-pro111.js","/ta-pro112.js","/ta-pro113.js","/ta-pro114.js","/ta-pro115.js","/ta-pro116.js","/ta-pro117.js","/ta-pro118.js","/ta-pro119.js","/ta-pro120.js","/ta-pro121.js","/ta-pro122.js","/ta-pro123.js","/ta-pro124.js","/ta-pro125.js","/ta-pro126.js","/ta-pro127.js","/ta-pro128.js","/ta-pro129.js","/ta-pro130.js","/ta-pro131.js","/ta-pro132.js","/ta-pro133.js","/ta-pro134.js","/ta-pro135.js","/ta-pro136.js","/ta-pro137.js","/ta-pro138.js","/ta-pro139.js","/ta-pro140.js","/ta-pro141.js","/ta-pro142.js","/ta-pro143.js","/ta-pro144.js","/ta-pro145.js","/public.html","/","/index.html"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(STATIC)).catch(()=>{}).then(()=>self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k=>k!==V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate" || u.pathname.endsWith("version.json") || u.pathname.startsWith("/api/")) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => caches.match(e.request).then(r => r || caches.match("/"))));
    return;
  }
  if (STATIC.includes(u.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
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
