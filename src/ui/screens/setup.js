// Tela de configuração da partida: modos em cartões selecionáveis, operação em pílulas, dificuldade em slider3.
// Lembra a última escolha. Enter começa a partida.
import { h, header, formatSeconds } from '../dom.js';
import { modeArt } from '../art.js';
import { MODES, getMode } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { formatNumber } from '../../core/format.js';

const PLAYABLE = MODES.filter((m) => !m.daily && m.id !== 'practice');
// Subtítulos curtos para os cartões (cabem em duas linhas); os modos mantêm a descrição completa.
const SHORT_DESCRIPTION = {
  sprint: '60 s para acertar o máximo',
  survival: '3 vidas, o tempo encolhe',
  timeattack: '20 contas, cada erro custa 5 s',
  truefalse: '60 s, certo ou errado',
  hidden: 'Ache o número que falta',
};
const DEFAULT_SETUP = { mode: 'sprint', op: 'mixed', diff: 'medium' };

function has(list, id) {
  return list.some((item) => item.id === id);
}

function loadSetup(ctx, params) {
  const saved = ctx.storage.get('lastSetup', null);
  const base = { ...DEFAULT_SETUP, ...(saved && typeof saved === 'object' ? saved : {}) };
  let mode = has(PLAYABLE, base.mode) ? base.mode : DEFAULT_SETUP.mode;
  if (has(PLAYABLE, params.mode)) mode = params.mode;
  return {
    mode,
    op: has(OPERATIONS, base.op) ? base.op : DEFAULT_SETUP.op,
    diff: has(DIFFICULTIES, base.diff) ? base.diff : DEFAULT_SETUP.diff,
  };
}

function setPressed(el, on) {
  el.setAttribute('aria-pressed', on ? 'true' : 'false');
}

// Cartão de modo: grafismo pequeno, nome e subtítulo. Selecionado acende com a cor de marca (CSS).
function modeChoice(mode, onPick) {
  return h('button', { type: 'button', class: 'card selectable mode-choice', onclick: onPick },
    h('span', { class: 'mode-choice-art' }, modeArt(mode.id, { width: 84, height: 102 })),
    h('span', { class: 'card-title', text: mode.name }),
    h('span', { class: 'card-desc', text: SHORT_DESCRIPTION[mode.id] ?? mode.description }),
  );
}

export function render(container, params, ctx) {
  const state = loadSetup(ctx, params || {});
  const modeButtons = new Map();
  const opButtons = new Map();
  const diffButtons = new Map();
  const bestEl = h('p', { class: 'setup-best', attrs: { 'aria-live': 'polite' } });
  const diffControl = h('div', { class: 'slider3', role: 'group', 'aria-label': 'Dificuldade' });

  function bestText() {
    const mode = getMode(state.mode);
    const best = ctx.leaderboard.personalBest(leaderboardKey(state.mode, state.op, state.diff, null));
    if (best === null) return 'Ainda sem recorde nesta combinação. Bata o primeiro!';
    const value = mode.rankBy === 'time' ? formatSeconds(best) : `${formatNumber(best)} pontos`;
    return `Seu recorde nesta combinação: ${value}`;
  }

  function refresh() {
    for (const [id, btn] of modeButtons) setPressed(btn, id === state.mode);
    for (const [id, btn] of opButtons) setPressed(btn, id === state.op);
    const diffIndex = Math.max(0, DIFFICULTIES.findIndex((d) => d.id === state.diff));
    diffControl.style.setProperty('--idx', String(diffIndex));
    for (const [id, btn] of diffButtons) setPressed(btn, id === state.diff);
    bestEl.textContent = bestText();
  }

  function start() {
    ctx.storage.set('lastSetup', { mode: state.mode, op: state.op, diff: state.diff });
    ctx.navigate(`#/game?mode=${state.mode}&op=${state.op}&diff=${state.diff}`);
  }

  const modeGrid = h('div', { class: 'mode-grid', attrs: { role: 'group', 'aria-label': 'Modo de jogo' } },
    PLAYABLE.map((m) => {
      const btn = modeChoice(m, () => {
        state.mode = m.id;
        refresh();
      });
      modeButtons.set(m.id, btn);
      return btn;
    }),
  );

  const opPills = h('div', { class: 'pills', attrs: { role: 'group', 'aria-label': 'Operação' } },
    OPERATIONS.map((o) => {
      const btn = h('button', {
        type: 'button',
        class: 'pill',
        onclick: () => {
          state.op = o.id;
          refresh();
        },
      }, o.label);
      opButtons.set(o.id, btn);
      return btn;
    }),
  );

  for (const d of DIFFICULTIES) {
    const btn = h('button', {
      type: 'button',
      onclick: () => {
        state.diff = d.id;
        refresh();
      },
    }, d.label);
    diffButtons.set(d.id, btn);
    diffControl.append(btn);
  }

  const startButton = h('button', { type: 'button', class: 'pill-btn brand start-btn', onclick: start }, 'Começar');

  container.append(
    header('Jogar', { back: '#/', backLabel: 'Início' }),
    h('section', { class: 'setup-section' },
      h('h2', { class: 'micro setup-label', text: 'Modo' }),
      modeGrid,
    ),
    h('section', { class: 'setup-section' },
      h('h2', { class: 'micro setup-label', text: 'Operação' }),
      opPills,
    ),
    h('section', { class: 'setup-section' },
      h('h2', { class: 'micro setup-label', text: 'Dificuldade' }),
      diffControl,
      bestEl,
    ),
    h('div', { class: 'setup-foot' },
      startButton,
      h('p', { class: 'setup-hint', text: 'Pressione Enter para começar.' }),
    ),
  );

  refresh();

  const onKey = (e) => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target instanceof Element && e.target.closest('a')) return;
    e.preventDefault();
    start();
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}
