// 🔔 إشعارات الموبايل بس (v8.0). مفيش تخزين صفحات ولا طلبات: النطاق بتاعه ./push-teens/ و ./push-dar/ ومفيش صفحات هناك.
const SITE = /push-dar\/$/.test(self.registration.scope) ? 'dar' : 'teens', HOME = new URL(SITE === 'dar' ? './?site=dar' : './', self.location.href).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || 'مشكاة', { body: d.b || '', icon: `icon-${SITE}-192.png`, badge: 'icon-badge.png', dir: 'rtl', lang: 'ar', tag: d.g || undefined }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), dar = (u) => /[?&]site=dar(&|$)/.test(new URL(u).search);
    const w = all.find((c) => { const u = new URL(c.url); return u.pathname.replace(/index\.html$/, '') === new URL(HOME).pathname && dar(c.url) === (SITE === 'dar'); });
    if (w) { try { await w.focus(); w.postMessage({ mkGo: 'alerts' }); return; } catch (x) {} }
    await self.clients.openWindow(HOME + (SITE === 'dar' ? '&' : '?') + 'go=alerts');
  })());
});
