// Service worker: o app abre offline depois do primeiro acesso.
const CACHE = 'vice100-v3';
const SHELL = ['/', '/index.html', '/style.css', '/i18n.js', '/app.js', '/icon.svg', '/icon-192.png', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Rede primeiro (pega atualizações); cache só para a casca do app. A API fica fora do cache:
// o conteúdo do módulo é guardado pelo próprio app, por conta.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok && url.origin === location.origin) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('/index.html')))
  );
});

// ---- push ----
// Chega o push: mostra a notificação e avisa o app aberto (para atualizar o sininho).
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: e.data && e.data.text() }; }
  const title = d.title || 'Vice Detonado';
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body: d.body || '',
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      tag: 'n' + (d.id || ''),
      data: { id: d.id || null },
    }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => cs.forEach((c) => c.postMessage({ type: 'push', id: d.id }))),
  ]));
});
// Tocou na notificação: abre (ou traz para a frente) o app já no conteúdo dela.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data && e.notification.data.id;
  const target = new URL(id ? '/#/n/' + id : '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => new URL(x.url).origin === self.location.origin);
    if (c && c.navigate) return c.navigate(target).then((w) => (w || c).focus()).catch(() => self.clients.openWindow(target));
    return self.clients.openWindow(target);
  }));
});
