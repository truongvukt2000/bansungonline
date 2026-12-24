// Mạng trước, bộ nhớ đệm sau: luôn chạy bản mới, mất mạng vẫn chơi được. File có ?v= không đổi nên lấy từ bộ nhớ đệm.
const C = 'dtp-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dtp-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const page = e.request.mode === 'navigate', key = page ? u.origin + u.pathname : e.request.url;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(key); if (hit && u.searchParams.has('v') && !page) return hit;
    try { const r = await fetch(e.request); if (r.ok) c.put(key, r.clone()); return r; } catch (err) { if (hit) return hit; throw err; }
  })());
});
