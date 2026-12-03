/* Arkade : service worker.
   1. Hors ligne : le site et les jeux sont gardés en cache, donc ils marchent même
      sans connexion ou sur une connexion très lente.
   2. Mode PSP (sw.js?coi=1) : ajoute les en-têtes COOP/COEP dont la PSP a besoin
      (repris de coi-serviceworker, MIT, Guido Zuidhof et contributeurs).
   Pense à changer VERSION à chaque mise en ligne, pour que tout le monde reçoive la nouvelle version. */
const VERSION = 'arkade-2026-12-03b';
const EMU_CACHE = 'arkade-emu-4.2.3';
const COI = new URL(self.location.href).searchParams.get('coi') === '1';

const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'apple-touch-icon.png',
  'icons/icon-192.png', 'icons/icon-512.png',
  'blocs-styles.js', 'js/casse-briques.js', 'js/demineur.js', 'js/arene.js', 'js/course.js', 'js/peluches.js', 'js/emu-online.js', 'js/party.js',
  'vendor/firebase/firebase-app-compat.js', 'vendor/firebase/firebase-auth-compat.js', 'vendor/firebase/firebase-database-compat.js'
];

/* services en ligne : jamais mis en cache (comptes, base de données, IA) */
const LIVE = /(firebasedatabase\.app|firebaseio\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|api\.anthropic\.com)/;
/* fichiers externes qu'on peut garder pour le hors-ligne */
const STATIC_EXT = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com|cdn\.jsdelivr\.net|cdn\.emulatorjs\.org)$/;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then((c) =>
    Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))
  ));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== EMU_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function withCoi(res) {
  if (!COI || !res || res.status === 0) return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'cross-origin');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

function timeout(ms) { return new Promise((_, ko) => setTimeout(() => ko(new Error('timeout')), ms)); }

/* page et fichiers du site : réseau d'abord (pour avoir toujours la dernière version),
   cache si le réseau est absent ou trop lent */
async function networkFirst(req, key) {
  const c = await caches.open(VERSION);
  const net = fetch(req).then((res) => {
    if (res && res.ok) c.put(key || req, res.clone()).catch(() => {});
    return res;
  });
  net.catch(() => {});
  try {
    return await Promise.race([net, timeout(6000)]);
  } catch (e) {
    const hit = (await c.match(key || req, { ignoreSearch: true })) || (key ? await c.match('./') : null);
    /* rien en cache (première visite sur une connexion lente) : on attend quand même le réseau */
    return hit || net;
  }
}

/* fichiers : réponse immédiate depuis le cache, mise à jour en arrière-plan */
async function staleWhileRevalidate(req, cacheName) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req);
  const net = fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  return hit || (await net) || Response.error();
}

/* moteurs d'émulateur (gros fichiers qui ne changent jamais) : cache d'abord */
async function cacheFirst(req, cacheName) {
  const c = await caches.open(cacheName);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) c.put(req, res.clone()).catch(() => {});
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (LIVE.test(url.hostname)) return;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;

  let p;
  if (req.mode === 'navigate') p = networkFirst(req, 'index.html');
  else if (url.origin === self.location.origin) {
    if (/\/emulatorjs\/cores\//.test(url.pathname)) p = cacheFirst(req, EMU_CACHE);
    else if (req.headers.get('range')) return;
    else if (/\/emulatorjs\//.test(url.pathname)) p = staleWhileRevalidate(req, EMU_CACHE);
    else p = networkFirst(req);
  } else if (STATIC_EXT.test(url.hostname)) {
    p = /(-wasm\.data|\/cores\/)/.test(url.pathname) ? cacheFirst(req, EMU_CACHE) : staleWhileRevalidate(req, VERSION);
  } else if (COI) p = fetch(req);
  else return;

  e.respondWith(p.then(withCoi).catch(() => Response.error()));
});
