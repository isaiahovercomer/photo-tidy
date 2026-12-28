/* 主恢復相簿收納師 Lord's Recovery Album Keeper — offline cache. Bump CACHE when any file changes.
   Page, script and manifest: network first, so a new version shows on the first visit; the cache is the offline fallback.
   Models, library and icons: cache first, because they are large and rarely change. */
const CACHE = 'album-keeper-v3.5.1-brand';
const SHELL = ['./', 'index.html', 'softui.css', 'app.js', 'worker.js', 'insightface.js', 'smart-categories.js', 'lenso-search.js', 'cloud.js', 'photo-studio.js', 'timeline-views.js', 'platform-guides.js', 'scan-engine.js', 'curation-tools.js', 'local-ai-search.js', 'story-video.js', 'church-scenes.js', 'cache-resume.js', 'heic-meta.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('album-keeper-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const keep = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (u.pathname.includes('/api/')) return;
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  const cached = () => caches.match(req, { ignoreSearch: true });
  if (/\/(models|vendor|icons)\//.test(u.pathname)) { e.respondWith(cached().then(hit => hit || fetch(req).then(res => keep(req, res)))); return; }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => keep(req, res)).catch(() => cached().then(hit => hit || Response.error())));
});
