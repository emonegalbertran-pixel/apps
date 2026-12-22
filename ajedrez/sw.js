const PRE = "ajedrez-", CACHE = PRE + "5";
const FILES = ["ejercicios.js", "./", "manifest.webmanifest", "icon-180.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// primero la red, sin copias viejas; si no hay conexion o tarda, la copia guardada
self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || !q.url.startsWith(self.registration.scope)) return;
  const url = q.url.split(/[?#]/)[0];
  const net = fetch(url, { cache: "no-cache" }).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(url, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(url);
    if (!hit) return net;
    const late = new Promise(ok => setTimeout(() => ok(hit), 4000));
    const r = await Promise.race([net.catch(() => hit), late]);
    return r.ok ? r : hit;
  })());
});