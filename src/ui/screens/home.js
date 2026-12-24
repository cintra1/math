// Capa da home: título em display, frase curta, Ilha do Desafio Diário, carrossel de modos com grafismos
// e links para as outras telas (contracts/identity.md §7). Sem listas agrupadas.
import { playfulMascot } from '../mascot.js';
import { h, formatSeconds } from '../dom.js';
import { icon } from '../icons.js';
import { modeArt } from '../art.js';
import { MODES } from '../../core/modes.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { todayKey } from '../../core/rng.js';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const PLAYABLE = MODES.filter((m) => !m.daily && m.id !== 'practice');
const STEP_GAP = 14;

// Melhor tempo do Desafio Diário de hoje (ms) ou null.
function dailyBest(ctx) {
  try {
    const best = ctx.leaderboard?.personalBest(leaderboardKey('daily', null, null, todayKey()));
    return best === undefined ? null : best;
  } catch {
    return null;
  }
}

// Ilha do desafio: pílula preta com data, melhor tempo e "Jogar o desafio". Morfa para a Ilha da partida.
function dailyCard(ctx) {
  const best = dailyBest(ctx);
  return h('section', { class: 'daily', 'aria-labelledby': 'daily-title' },
    h('div', { class: 'daily-top' },
      h('span', { class: 'micro daily-kicker', text: 'Desafio diário' }),
      h('span', { class: 'micro daily-date', text: DATE_FORMAT.format(new Date()) }),
    ),
    h('h2', { id: 'daily-title', class: 'h2 daily-title', text: 'As mesmas 15 contas para todos hoje' }),
    h('div', { class: 'daily-foot' },
      h('p', { class: 'daily-best' },
        best !== null
          ? ['Melhor tempo hoje: ', h('strong', { text: formatSeconds(best) })]
          : 'Ainda sem tempo hoje',
      ),
      h('a', { class: 'pill-btn', href: '#/game?mode=daily', text: 'Jogar o desafio' }),
    ),
  );
}

// Cartão de modo: link para a configuração do modo, com o grafismo em cima.
function modeCard(mode) {
  return h('a', { class: 'card mode-card press', href: `#/play?mode=${mode.id}` },
    modeArt(mode.id, { width: 280, height: 340 }),
    h('div', { class: 'mode-text' },
      h('h3', { class: 'card-title', text: mode.name }),
      h('p', { class: 'card-desc', text: mode.description }),
    ),
  );
}

// Carrossel com setas só em telas largas (CSS). Cada seta rola um cartão.
function carouselBlock() {
  const track = h('div', { class: 'carousel', attrs: { role: 'list', 'aria-label': 'Modos de jogo' } },
    PLAYABLE.map((m) => h('div', { role: 'listitem' }, modeCard(m))),
  );
  const step = (dir) => {
    const first = track.firstElementChild;
    const width = first ? first.getBoundingClientRect().width : 260;
    track.scrollBy({ left: dir * (width + STEP_GAP), behavior: 'smooth' });
  };
  const prev = h('button', { type: 'button', class: 'carousel-nav prev', 'aria-label': 'Modo anterior', onclick: () => step(-1) },
    icon('chevron-left', { size: 20 }));
  const next = h('button', { type: 'button', class: 'carousel-nav next', 'aria-label': 'Próximo modo', onclick: () => step(1) },
    icon('chevron-right', { size: 20 }));
  return h('section', { class: 'modes-block', 'aria-labelledby': 'modes-title' },
    h('h2', { id: 'modes-title', class: 'micro modes-title', text: 'Modos' }),
    h('div', { class: 'carousel-wrap' }, prev, track, next),
  );
}

const ENTRY_LINKS = [
  ['#/train', 'Treino', 'lightbulb'],
  ['#/stats', 'Estatísticas', 'chart-bar'],
  ['#/ranking', 'Ranking', 'trophy'],
  ['#/settings', 'Configurações', 'gear'],
];

export function render(container, params, ctx) {
  container.append(
    h('section', { class: 'cover', attrs: { 'data-hero': 'banner' } },
      h('div', { class: 'cover-text' },
        h('h1', { class: 'display cover-title', text: 'Fibo' }),
        h('p', { class: 'cover-lede', text: 'Cálculo mental rápido com o Fibo, o coelho de Fibonacci. Uma conta por vez, cada vez mais rápido.' }),
        h('div', { class: 'cover-actions' },
          h('a', { class: 'pill-btn', href: '#/play', text: 'Jogar' }),
          h('a', { class: 'pill-btn ghost', href: '#/learn', text: 'Aprender' }),
        ),
      ),
      h('div', { class: 'cover-fibo' }, playfulMascot({ size: 280 })),
    ),
    dailyCard(ctx),
    carouselBlock(),
    h('nav', { class: 'home-links', attrs: { 'aria-label': 'Mais telas' } },
      ENTRY_LINKS.map(([href, text, name]) => h('a', { class: 'pill', href },
        icon(name, { size: 16 }),
        text,
      )),
    ),
    h('p', { class: 'home-footnote', text: ctx.cloud?.enabled
      ? 'Funciona offline. Seus recordes entram no ranking global quando há internet.'
      : 'Funciona offline. Seus recordes ficam neste dispositivo.' }),
  );
}
