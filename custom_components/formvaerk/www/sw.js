// Gemmer appen på enheden, så den virker uden internet.
const CACHE = 'formvaerk-v13';
// CAD-delen til STEP-filer er stor og ændrer sig sjældent. Den gemmes for sig, første gang den bruges.
const KERNE = 'formvaerk-occt-5.28.0';
const FILES = ['./index.html', './cad.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './lib/three.module.js', './lib/addons/controls/OrbitControls.js', './lib/addons/utils/BufferGeometryUtils.js', './lib/manifold.js', './lib/manifold.wasm', './lib/qrcode.js', './lib/addons/loaders/FontLoader.js', './lib/addons/environments/RoomEnvironment.js', './lib/addons/lines/Line2.js', './lib/addons/lines/LineGeometry.js', './lib/addons/lines/LineMaterial.js', './lib/addons/lines/LineSegments2.js', './lib/addons/lines/LineSegmentsGeometry.js', './lib/fonts/geist.woff2', './lib/fonts/sans.json', './lib/fonts/sans-fed.json', ...['vinkel', 'skilt', 'boks', 'roer', 'boes', 'knop', 'leje', 'skaal'].map(n => './skabeloner/' + n + '.webp')];
const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== KERNE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Kun appens egne filer håndteres. API-kald og login går altid direkte til serveren.
// Nyeste udgave hentes fra serveren, men svarer den ikke inden 3 sekunder (dårligt signal), bruges den gemte udgave.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  if (url.pathname.includes('/lib/occt/')) {
    e.respondWith(caches.open(KERNE).then(c => c.match(url.pathname).then(r => r || fetch(url.pathname, { credentials: 'same-origin' }).then(res => {
      if (res.ok) c.put(url.pathname, res.clone()).catch(() => {});
      return res;
    }))));
    return;
  }
  const fraCache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
  // Telefonens egen browser-cache springes over, så en ny version altid hentes.
  const net = fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
    return res;
  });
  e.respondWith(new Promise(resolve => {
    let done = false;
    const brug = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => fraCache().then(r => r ? brug(r) : net.then(brug, () => {})), 3000);
    net.then(r => { clearTimeout(t); brug(r); }, () => { clearTimeout(t); fraCache().then(r => brug(r || Response.error())); });
  }));
});
