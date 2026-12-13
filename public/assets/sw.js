// Service worker da MA RY: só recebe os avisos (Web Push) e abre o site no lugar certo ao tocar.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'MA RY', {
    body: d.texto || 'Você tem uma mensagem nova.', icon: '/assets/app-icon-192.png', badge: '/assets/favicon-64.png',
    tag: d.tag || 'mary', renotify: true, vibrate: [300, 100, 300], data: { url: d.url || '/cliente' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const alvo = new URL(e.notification.data?.url || '/cliente', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
    for (const c of lista) if (c.url.startsWith(self.location.origin)) { c.focus(); if ('navigate' in c && c.url !== alvo) c.navigate(alvo).catch(() => {}); return; }
    return self.clients.openWindow(alvo);
  }));
});
