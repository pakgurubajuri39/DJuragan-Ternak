/* DJuragan Ternak Simulator - service worker: seluruh game disimpan di perangkat sehingga bisa dimainkan tanpa internet.
 * djuragan-3fd6e691ea81 diganti otomatis saat build (hash isi game). Versi baru terpasang di latar belakang dan dipakai pada pembukaan berikutnya. */
const VER = 'djuragan-3fd6e691ea81';
const SCOPE = self.registration.scope;
const FILES = ['', 'index.html', 'index.js', 'index.wasm.gz', 'index.pck', 'index.audio.worklet.js', 'index.png', 'index.icon.png',
  'index.apple-touch-icon.png', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(function (f) { return new URL(f, SCOPE).href; });

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    const c = await caches.open(VER);
    for (const u of FILES) {
      const r = await fetch(new Request(u, { cache: 'reload' }));
      if (!r.ok) throw new Error('gagal menyimpan ' + u + ' (' + r.status + ')');
      await c.put(u, r);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) { return k !== VER; }).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
    const cl = await self.clients.matchAll({ includeUncontrolled: true });
    cl.forEach(function (c) { c.postMessage({ t: 'offline-ready', v: VER }); });
  })());
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async function () {
    const c = await caches.open(VER);
    let hit = await c.match(req, { ignoreSearch: true });
    if (!hit && req.mode === 'navigate') hit = await c.match(new URL('index.html', SCOPE).href);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok) c.put(req, r.clone());
      return r;
    } catch (err) {
      return new Response('Offline: berkas belum tersimpan di perangkat.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
