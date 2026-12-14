const CACHE = 'ludotheque-v10';
const SHELL = ['./', 'index.html', 'style.css', 'fonts.css', 'app.js', 'qrcode.js', 'jsQR.js', 'detour.js',
  'consoles.json', 'data/catalogue.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))));
    try {
      const css = await (await c.match('fonts.css')).text();
      const urls = [...css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map((m) => m[1]);
      await Promise.allSettled(urls.map((u) => c.add(new Request(u, { cache: 'reload' }))));
    } catch { /* polices optionnelles */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (/\.(webm|mp3|ogg)$/i.test(u.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(CACHE);
        c.put('index.html', r.clone());
        return r;
      } catch {
        return (await caches.match('index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    const net = fetch(req).then((r) => {
      if (r.ok) c.put(req, r.clone());
      return r;
    }).catch(() => hit);
    return hit || net;
  })());
});
