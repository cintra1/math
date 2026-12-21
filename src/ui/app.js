// Roteador por hash e ponto de entrada da UI. Ver contracts/ui.md.
import { storage } from '../core/storage.js';
import { createLeaderboard } from '../core/leaderboard.js';
import { createProgress } from '../core/progress.js';
import { createSettings } from '../core/settings.js';
import { CLOUD } from '../core/cloud-config.js';
import { createCloud } from '../core/cloud.js';
import { createSync } from '../core/sync.js';
import { createCloudLeaderboard } from '../core/cloud-leaderboard.js';
import { createFeedback } from './feedback.js';
import { h, clear } from './dom.js';
import { reveal } from './motion.js';
import * as home from './screens/home.js';
import * as setup from './screens/setup.js';
import * as game from './screens/game.js';
import * as result from './screens/result.js';
import * as ranking from './screens/ranking.js';
import * as learn from './screens/learn.js';
import * as lesson from './screens/lesson.js';
import * as practice from './screens/practice.js';
import * as train from './screens/train.js';
import * as stats from './screens/stats.js';
import * as settingsScreen from './screens/settings.js';

const SCREENS = {
  home,
  setup,
  game,
  result,
  ranking,
  learn,
  lesson,
  practice,
  train,
  stats,
  settings: settingsScreen,
};

const app = document.getElementById('app');

// Nuvem (Supabase): progresso e ranking global. O armazenamento local segue como cache rápido e offline;
// `synced` avisa a sincronização quando algo que vale a pena guardar muda.
const cloud = createCloud({ config: CLOUD, storage });
const sync = createSync({ storage, cloud });
const synced = sync.storage;

const settings = createSettings(synced);
const leaderboard = createCloudLeaderboard(createLeaderboard(synced), cloud, storage);

const ctx = {
  navigate,
  replaceRoute,
  setLeaveGuard,
  storage: synced,
  settings,
  cloud,
  sync,
  feedback: createFeedback(settings),
  leaderboard,
  progress: createProgress(synced),
  lastResult: null,
  applyTheme,
};

let cleanup = null;

// --- Tema (claro/escuro/automático) ---------------------------------------------------------
// settings.appearance: 'auto' remove data-theme (segue prefers-color-scheme); 'light'/'dark' forçam.
const THEME_COLORS = Object.freeze({ light: '#f4efe6', dark: '#120d0a' });
const darkQuery = globalThis.matchMedia ? globalThis.matchMedia('(prefers-color-scheme: dark)') : null;

// Ponto único de tema: atributo no <html> e <meta name="theme-color"> (a versão com media é removida).
function applyTheme() {
  const pref = settings.get().appearance;
  const root = document.documentElement;
  if (pref === 'light' || pref === 'dark') root.dataset.theme = pref;
  else delete root.dataset.theme;
  const resolved = pref === 'light' || pref === 'dark' ? pref : darkQuery?.matches ? 'dark' : 'light';
  setThemeColor(THEME_COLORS[resolved]);
}

function setThemeColor(color) {
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  let meta = metas[0];
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
  }
  for (const extra of [...metas].slice(1)) extra.remove();
  meta.removeAttribute('media');
  meta.setAttribute('content', color);
}

darkQuery?.addEventListener?.('change', () => applyTheme());
applyTheme();

// '#/game?mode=sprint' → { path: ['game'], query: { mode: 'sprint' } }
function parseHash(hash) {
  const raw = (hash || '').replace(/^#/, '');
  const qIndex = raw.indexOf('?');
  const pathPart = qIndex === -1 ? raw : raw.slice(0, qIndex);
  const queryPart = qIndex === -1 ? '' : raw.slice(qIndex + 1);
  const segments = pathPart
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });
  const query = {};
  for (const [k, v] of new URLSearchParams(queryPart)) query[k] = v;
  return { segments, query };
}

// Resolve a rota → { screen, params } ou null.
function resolve(hash) {
  const { segments, query } = parseHash(hash);
  const [first, second, third] = segments;

  if (segments.length === 0) return { screen: home, params: query };

  switch (first) {
    case 'play':
      return { screen: setup, params: query };
    case 'game':
      return { screen: game, params: query };
    case 'result':
      return { screen: result, params: query };
    case 'ranking':
      return { screen: ranking, params: query };
    case 'learn':
      return { screen: learn, params: query };
    case 'lesson':
      if (!second) return null;
      if (third === 'practice') return { screen: practice, params: { ...query, id: second } };
      return { screen: lesson, params: { ...query, id: second } };
    case 'train':
      return { screen: train, params: query };
    case 'stats':
      return { screen: stats, params: query };
    case 'settings':
      return { screen: settingsScreen, params: query };
    default:
      return null;
  }
}

function normalizeHash(hash) {
  if (!hash || hash === '#' || hash === '#/') return '#/';
  return hash.startsWith('#') ? hash : '#' + hash;
}

// A rota vive em location.hash. `current` é a rota renderizada; `guard` (opcional) pede
// confirmação antes de sair de uma tela (ex.: partida em andamento).
let current = normalizeHash(location.hash);
let guard = null;
let guardOpen = false;

function setLeaveGuard(fn) {
  guard = typeof fn === 'function' ? fn : null;
}

// Cria histórico: a mudança de hash dispara 'hashchange', tratado em changeRoute (via hashchange).
// replace: true troca a entrada atual do histórico (ex.: partida → resultado, para "voltar" não reabrir a partida).
function navigate(hash, { replace = false } = {}) {
  const target = normalizeHash(hash);
  if (target === current) {
    route();
    return;
  }
  if (replace) {
    history.replaceState(null, '', target);
    changeRoute(target);
    return;
  }
  if (normalizeHash(location.hash) !== target) {
    location.hash = target;
    return;
  }
  changeRoute(target);
}

// Atualiza a rota sem redesenhar a tela (ex.: filtros do ranking).
function replaceRoute(hash) {
  const target = normalizeHash(hash);
  current = target;
  history.replaceState(null, '', target);
}

// Restaura a URL da rota atual (o endereço já pode ter sido trocado pelo navegador).
function restoreUrl() {
  if (normalizeHash(location.hash) !== current) history.pushState(null, '', current);
}

async function changeRoute(target) {
  if (target === current) return;

  if (guard) {
    restoreUrl();
    if (guardOpen) return; // já há uma confirmação aberta
    guardOpen = true;
    let allowed = false;
    try {
      allowed = Boolean(await guard(target));
    } catch (error) {
      console.error(error);
    } finally {
      guardOpen = false;
    }
    if (!allowed) return;
    guard = null;
    navigate(target);
    return;
  }

  current = target;
  window.dispatchEvent(new Event('routechange'));
  route();
}

window.addEventListener('hashchange', () => {
  changeRoute(normalizeHash(location.hash));
});

function renderStorageBanner() {
  if (storage.available) return;
  const existing = document.getElementById('storage-warning');
  if (existing) return;
  const banner = h('div', {
    id: 'storage-warning',
    class: 'banner warn banner-strip',
    role: 'status',
    text: 'Armazenamento indisponível: recordes não serão salvos.',
  });
  app.parentNode.insertBefore(banner, app);
}

function showError(container, error) {
  console.error(error);
  clear(container);
  container.appendChild(
    h('div', { class: 'banner error', role: 'alert' },
      'Não foi possível abrir esta tela. ',
      h('a', { href: '#/' }, 'Voltar ao início'),
    ),
  );
}

function runCleanup() {
  if (typeof cleanup === 'function') {
    try {
      cleanup();
    } catch (error) {
      console.error(error);
    }
  }
  cleanup = null;
}

// Troca de tela. Com View Transitions (e sem movimento reduzido), a pintura roda dentro de startViewTransition.
function route() {
  runCleanup();
  guard = null; // a guarda é de uma tela só
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition === 'function' && !reduce) {
    const transition = document.startViewTransition(paint);
    // A transição pode ser pulada (aba oculta, nova navegação): não é erro.
    transition.ready?.catch?.(() => {});
    transition.finished?.catch?.(() => {});
  } else {
    paint();
  }
}

function paint() {
  clear(app);
  window.scrollTo(0, 0);

  let match = resolve(current);

  if (!match) {
    // Rota desconhecida: substitui por '#/' sem criar histórico.
    current = '#/';
    history.replaceState(null, '', '#/');
    match = resolve('#/');
  }
  const hash = current;

  const container = h('section', { class: 'screen', 'data-route': hash.split('?')[0] });
  app.appendChild(container);

  try {
    const ret = match.screen.render(container, match.params, ctx);
    if (typeof ret === 'function') cleanup = ret;
  } catch (error) {
    showError(container, error);
  }
  // Entrada da tela (blur-in escalonado); roda dentro da view transition quando há uma.
  reveal(container);
}


renderStorageBanner();
route();

// Nuvem: ao abrir, traz/mescla o progresso e reenvia o que ficou pendente. Se algo mudou, redesenha as telas
// que só leem dados (nunca no meio de uma partida, lição ou treino).
const REDRAW_SAFE = new Set(['', 'play', 'ranking', 'learn', 'stats', 'settings']);
if (cloud.enabled) {
  sync.start().then(({ changed }) => {
    leaderboard.flushOutbox();
    if (!changed) return;
    applyTheme();
    if (REDRAW_SAFE.has(parseHash(current).segments[0] ?? '')) route();
  });
  window.addEventListener('online', () => {
    sync.flush();
    leaderboard.flushOutbox();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sync.flush({ keepalive: true });
  });
}
