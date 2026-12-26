/* Só recebe avisos. Não guarda páginas: o app sempre abre a versão mais nova. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { /* mostra o texto padrão */ }
  e.waitUntil(self.registration.showNotification(String(d.title || 'Daybreak'), { body: String(d.body || 'Abra para ver a sua escala.'), tag: String(d.tag || 'daybreak'), icon: 'icone-192.png', badge: 'icone-192.png', lang: 'pt-BR' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow(self.registration.scope); }));
});
