// Astro works without internet. The page itself is always checked for a newer version first;
// voices and pictures never change under the same address, so the saved copy is used straight away.
const SHELL = 'astro-shell-13f0832d70', MEDIA = 'astro-media-1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'files.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'fonts/reading.woff2', 'fonts/reading-bold.woff2', 'fonts/bagel.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL && k !== MEDIA) await caches.delete(k);
  try { // drop voices that a newer version has replaced
    const list = await (await caches.match('files.json')).json(), ok = new Set(list.map(([f, n, v]) => new URL(f + (v ? '?v=' + v : ''), self.registration.scope).href)), c = await caches.open(MEDIA);
    for (const r of await c.keys()) if (!ok.has(r.url)) await c.delete(r);
  } catch (x) { /* nothing saved yet */ }
  await self.clients.claim();
})()); });
const isMedia = (u) => /\/(audio|pics)\//.test(u.pathname);
async function media(req) {
  const c = await caches.open(MEDIA), hit = await c.match(req.url); if (hit) return hit;
  try { const r = await fetch(req); if (r.ok && r.status === 200) c.put(req.url, r.clone()); return r; } catch (x) { return (await c.match(req.url, { ignoreSearch: true })) || Response.error(); }
}
async function shell(req) {
  const saved = () => caches.open(SHELL).then((c) => c.match(req.url, { ignoreSearch: true })).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const net = fetch(req.url, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(SHELL).then((c) => c.put(req.url, k)); } return r; });
  const slow = new Promise((ok) => setTimeout(() => saved().then((r) => r && ok(r)), 4000));
  try { return await Promise.race([net, slow]); } catch (x) { return (await saved()) || Response.error(); }
}
self.addEventListener('fetch', (e) => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith(isMedia(u) ? media(e.request) : shell(e.request)); });
