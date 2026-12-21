// Service worker do Fibo. Ver specs/002-production-site/contracts/production.md (PWA).
// CI substitui a versão pela SHA do commit (ver .github/workflows/deploy.yml).
const VERSION = 'dev';
const CACHE = 'mathsprint-' + VERSION;

// Caminhos relativos ao escopo do service worker (o site roda em /math/ no Pages).
const PRECACHE = [
  './',
  'css/style.css',
  'fonts/Geist-Variable.woff2',
  'fonts/GeistMono-Variable.woff2',
  'icons/apple-touch-icon.png',
  'icons/favicon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'img/fibo/cheer.webp',
  'img/fibo/happy.webp',
  'img/fibo/idle.webp',
  'img/fibo/sad.webp',
  'index.html',
  'manifest.webmanifest',
  'src/core/cloud-config.js',
  'src/core/cloud-leaderboard.js',
  'src/core/cloud.js',
  'src/core/format.js',
  'src/core/generators/addition.js',
  'src/core/generators/division.js',
  'src/core/generators/logarithms.js',
  'src/core/generators/multiplication.js',
  'src/core/generators/powers.js',
  'src/core/generators/subtraction.js',
  'src/core/leaderboard.js',
  'src/core/modes.js',
  'src/core/progress.js',
  'src/core/questions.js',
  'src/core/rng.js',
  'src/core/scoring.js',
  'src/core/settings.js',
  'src/core/share.js',
  'src/core/storage.js',
  'src/core/sync.js',
  'src/learn/index.js',
  'src/learn/lessons/addition.js',
  'src/learn/lessons/division.js',
  'src/learn/lessons/logarithms.js',
  'src/learn/lessons/multiplication.js',
  'src/learn/lessons/powers.js',
  'src/learn/lessons/subtraction.js',
  'src/learn/solver.js',
  'src/ui/app.js',
  'src/ui/art.js',
  'src/ui/dom.js',
  'src/ui/feedback.js',
  'src/ui/icons.js',
  'src/ui/island.js',
  'src/ui/keypad.js',
  'src/ui/mascot.js',
  'src/ui/motion.js',
  'src/ui/pwa.js',
  'src/ui/screens/game.js',
  'src/ui/screens/home.js',
  'src/ui/screens/learn.js',
  'src/ui/screens/lesson.js',
  'src/ui/screens/practice.js',
  'src/ui/screens/ranking.js',
  'src/ui/screens/result.js',
  'src/ui/screens/settings.js',
  'src/ui/screens/setup.js',
  'src/ui/screens/stats.js',
  'src/ui/screens/train.js',
  'src/ui/toast.js',
];

const base = self.registration ? self.registration.scope : self.location.href;
const abs = (p) => new URL(p, base).href;
const INDEX = abs('index.html');

self.addEventListener('install', (event) => {
  // Sem skipWaiting automático: a nova versão espera o usuário clicar em "Atualizar".
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map(abs))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('mathsprint-') && k !== CACHE)
          .map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// Navegação: responde com o index.html em cache (cache-first) e atualiza em segundo plano.
async function handleNavigation(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(INDEX, { ignoreSearch: true });
  const update = fetch(INDEX, { cache: 'no-cache' }).then((res) => {
    if (res.ok) return cache.put(INDEX, res.clone()).then(() => res);
    return res;
  });
  event.waitUntil(update.catch(() => {}));
  if (cached) return cached;
  return update;
}

// Demais GETs: stale-while-revalidate.
async function handleAsset(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(event.request);
  const network = fetch(event.request).then((res) => {
    if (res.ok) return cache.put(event.request, res.clone()).then(() => res);
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  if (cached) return cached;
  try {
    return await network;
  } catch {
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // cross-origin: ignora
  if (req.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
  } else {
    event.respondWith(handleAsset(event));
  }
});
