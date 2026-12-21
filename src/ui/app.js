// Roteador por hash e ponto de entrada da UI. Ver contracts/ui.md.
import { storage } from '../core/storage.js';
import { createLeaderboard } from '../core/leaderboard.js';
import { createProgress } from '../core/progress.js';
import { h, clear } from './dom.js';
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
};

const app = document.getElementById('app');

const ctx = {
  navigate,
  replaceRoute,
  storage,
  leaderboard: createLeaderboard(storage),
  progress: createProgress(storage),
  lastResult: null,
};

let cleanup = null;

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
    default:
      return null;
  }
}

function normalizeHash(hash) {
  if (!hash || hash === '#' || hash === '#/') return '#/';
  return hash.startsWith('#') ? hash : '#' + hash;
}

// A rota atual fica em memória (não em location.hash): a página roda dentro de um iframe
// cujo hosting só repassa hashes simples. Links '#/...' são interceptados abaixo.
let current = location.hash.startsWith('#/') ? location.hash : '#/';

function navigate(hash) {
  current = normalizeHash(hash);
  window.dispatchEvent(new Event('routechange'));
  route();
}

// Atualiza a rota sem redesenhar a tela (ex.: filtros do ranking).
function replaceRoute(hash) {
  current = normalizeHash(hash);
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  navigate(a.getAttribute('href'));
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

function route() {
  runCleanup();
  clear(app);
  window.scrollTo(0, 0);

  const hash = current;
  let match = resolve(hash);

  if (!match) {
    // Rota desconhecida: volta ao início sem deixar a tela vazia.
    current = '#/';
    match = resolve('#/');
  }

  const container = h('section', { class: 'screen', 'data-route': hash.split('?')[0] });
  app.appendChild(container);

  try {
    const ret = match.screen.render(container, match.params, ctx);
    if (typeof ret === 'function') cleanup = ret;
  } catch (error) {
    showError(container, error);
  }
}


renderStorageBanner();
route();
