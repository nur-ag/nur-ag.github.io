// Keeps the whole game on the device after the first visit. The voices are kept apart, by content, so an update is small:
// a voice that hasn't changed is never fetched twice, and one that has arrived is kept even if the app is closed halfway.
// A single game (yupieland/colorear/ and so on) asks for this same worker with ?solo=, and keeps only what it needs.
const ASK = new URL(self.location.href).searchParams, SOLO = (ASK.get('solo') || '').replace(/[^a-z-]/g, ''), OLD = SOLO ? 'yupieland-solo-' + SOLO + '-' : 'yupieland-', NAME = OLD + 'b229fc0928', KEEP = 'luna-voices', FILES = SOLO ? ['app.js', 'app.css', SOLO + '/', SOLO + '/index.html', SOLO + '/manifest.webmanifest', 'icons/' + SOLO + '-192.png', 'icons/' + SOLO + '-512.png'] : ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'], VOICES = [["voice/es.ogg","cc11cf85b1",2628549],["voice/fr.ogg","8914a7f3dc",2674833],["voice/en.ogg","d34e006c8f",2549463]];
// Every address gets the version on the end, so that no cache between here and the site can hand back an older file.
const fresh = f => new Request(f + (f.includes('?') ? '' : '?v=202701010954'), { cache: 'reload' });
async function voice([file, tag, size]) {
  const keep = await caches.open(KEEP), key = file + '?v=' + tag; if (await keep.match(key)) return;
  for (const n of await caches.keys()) { const r = n !== KEEP && (await (await caches.open(n)).match(file)); if (r && (await r.clone().blob()).size === size) return keep.put(key, r); }
  const r = await fetch(fresh(key)); if (!r.ok) throw new Error(file); await keep.put(key, r);
}
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(NAME); for (const f of FILES) { const r = await fetch(fresh(f)); if (!r.ok) throw new Error(f); await c.put(f, r); } for (const q of VOICES) if (!SOLO || q[0].endsWith('/' + ASK.get('l') + '.ogg')) await voice(q); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(OLD) && n !== NAME) await caches.delete(n);
  const keep = await caches.open(KEEP); for (const r of await keep.keys()) if (!VOICES.some(q => r.url.endsWith(q[0] + '?v=' + q[1]))) await keep.delete(r); await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const path = new URL(e.request.url).pathname, q = VOICES.find(q => path.endsWith('/' + q[0]));
  e.respondWith((async () => (q ? await (await caches.open(KEEP)).match(q[0] + '?v=' + q[1]) : await (await caches.open(NAME)).match(e.request, { ignoreSearch: true })) ?? fetch(e.request))());
});
