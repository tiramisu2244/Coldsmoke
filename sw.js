// Keeps the last copy of the game on the phone, so it opens at once next time and still opens with no signal.
// The page itself is always asked for fresh first; the big game file is named after its version, so a kept one is always right.
const BOX = 'coldsmoke-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const put = async (key, r) => { const b = await caches.open(BOX); await b.put(key, r); return b; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), home = new URL(self.registration.scope); if (q.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return; const f = u.pathname.slice(home.pathname.length);
  if (q.mode === 'navigate' && (f === '' || f === 'index.html')) { // fresh if it comes within four seconds, otherwise the kept one
    e.respondWith((async () => {
      const kept = () => caches.match(home.href, { cacheName: BOX }), net = fetch(q).then(async r => { if (r.ok) await put(home.href, r.clone()); return r; });
      const r = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(ok, 4000, null))]); return r || await kept() || net;
    })()); return;
  }
  if (f === 'game.js' && u.search) e.respondWith((async () => { const had = await caches.match(q.url, { cacheName: BOX }); if (had) return had; const r = await fetch(q); if (r.ok) { const b = await put(q.url, r.clone()); for (const k of await b.keys()) if (k.url.includes('/game.js?') && k.url !== q.url) await b.delete(k); } return r; })());
  else if (/^(load|img)\/.*\.(webp|jpg)$/.test(f)) e.respondWith((async () => { // kept until a newer picture of the same name comes out
    const had = await caches.match(q.url, { cacheName: BOX }); if (had) return had; const r = await fetch(q); if (r.ok) { const b = await put(q.url, r.clone()); for (const k of await b.keys()) if (k.url !== q.url && k.url.split('?')[0] === q.url.split('?')[0]) await b.delete(k); } return r;
  })());
  else if (/\.(png|webmanifest)$/.test(f)) e.respondWith(fetch(q).then(async r => { if (r.ok) await put(q.url, r.clone()); return r; }).catch(async () => await caches.match(q.url, { cacheName: BOX }) || Response.error()));
});
