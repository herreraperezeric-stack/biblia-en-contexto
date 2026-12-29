// Guarda la app en el dispositivo para abrirla sin internet. La lista la escribe arma.py al crear la página.
const V = '__V__', F = __F__, BASE = ['index.html', 'app.css', 'manifest.webmanifest', 'libros.json', 'rv/JHN.json', 'str/c.json'];
const C = 'bc-' + V, RAIZ = new URL('./', self.location).pathname;
const INICIO = Object.keys(F).filter(p => BASE.includes(p) || p.endsWith('.js') || p.startsWith('letras/') || p.startsWith('iconos/'));
// el resumen en la dirección evita recibir una copia vieja de un paso intermedio
const baja = async (c, p) => { const r = await fetch(`${p}?${F[p]}`); if (!r.ok) throw new Error(p); await c.put(p, r.clone()); return r; };

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  for (const n of await caches.keys()) { // lo que no cambió se copia de la versión anterior, sin volver a descargarlo
    if (!n.startsWith('bc-') || n === C) continue;
    const o = await caches.open(n), v = await (await o.match('__lista'))?.json(); if (!v) continue;
    for (const p in F) if (v[p] === F[p] && !await c.match(p)) { const r = await o.match(p); if (r) await c.put(p, r); }
  }
  await Promise.all(INICIO.map(async p => { if (!await c.match(p)) await baja(c, p); }));
  await c.put('__lista', new Response(JSON.stringify(F), { headers: { 'Content-Type': 'application/json' } }));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('bc-') && n !== C) await caches.delete(n);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(RAIZ)) return;
  const p = decodeURIComponent(u.pathname.slice(RAIZ.length)) || 'index.html'; if (!Object.hasOwn(F, p)) return;
  e.respondWith((async () => { const c = await caches.open(C); return await c.match(p) || baja(c, p); })());
});

self.addEventListener('message', e => {
  if (e.data?.q === 'ya') self.skipWaiting();
  if (e.data?.q === 'falta') e.waitUntil((async () => { const c = await caches.open(C), hay = new Set((await c.keys()).map(r => decodeURIComponent(new URL(r.url).pathname.slice(RAIZ.length)))), T = Object.keys(F); e.ports[0].postMessage({ total: T.length, falta: T.filter(p => !hay.has(p)) }); })());
});
